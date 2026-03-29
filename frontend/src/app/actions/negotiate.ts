'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { formatSalary } from '@/lib/salary/salary-data'
import { checkRateLimit } from '@/lib/rate-limit'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

async function getAuthUser() {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => { } } }
    )
    const { data: { user } } = await supabase.auth.getUser()
    return user
}

export async function createNegotiationSession(data: {
    target_role: string;
    industry: string;
    years_experience: string;
    market_min: number;
    market_max: number;
    market_median: number;
    initial_offer: number;
    user_target: number;
}) {
    const user = await getAuthUser()
    if (!user) return { error: 'Unauthorized' }

    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => { } } }
    )

    const { data: session, error } = await supabase
        .from('negotiation_sessions')
        .insert({
            user_id: user.id,
            ...data
        })
        .select()
        .single()

    if (error) {
        console.error('[createNegotiationSession] error:', error)
        return { error: 'Something went wrong. Please try again.' }
    }
    return session
}

export async function sendNegotiationMessage(
    sessionId: string,
    userMessage: string,
    messageHistory: { role: 'user' | 'manager', content: string }[],
    context: {
        industry: string,
        targetRole: string,
        budgetMin: number,
        budgetMax: number,
        initialOffer: number,
        isOpening?: boolean
    }
) {
    const user = await getAuthUser()
    if (!user) return { error: 'Unauthorized' }

    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => { } } }
    )

    // ── Rate Limit Check ──────────────────────────────────────────────────────
    const { allowed } = await checkRateLimit(user.id, 'negotiate')
    if (!allowed) {
        return { error: 'RATE_LIMIT_EXCEEDED', data: null }
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    if (context.isOpening || userMessage === "START_NEGOTIATION") {
        const openingPrompt = `You are a hiring manager.
Start the salary negotiation by welcoming the candidate and making your initial offer.

Role: ${context.targetRole}
Your initial offer to make: ${formatSalary(context.initialOffer)}
Industry: ${context.industry}

Make the opening offer naturally in 2-3 sentences.
Be warm but professional. State the salary clearly.
Do not ask questions yet — just present the offer.`

        const result = await model.generateContent(openingPrompt)
        const managerResponse = result.response.text()

        await supabase
            .from('negotiation_sessions')
            .update({ messages: [{ role: 'manager', content: managerResponse }] })
            .eq('id', sessionId)
            .eq('user_id', user.id)

        return { data: managerResponse, error: null }
    }

    const systemPrompt = `You are a realistic hiring manager at a ${context.industry} company conducting a salary negotiation with a candidate returning to work after a career break.

Role being offered: ${context.targetRole}
Your budget range: ${context.budgetMin} to ${context.budgetMax} (keep this secret)
Initial offer you made: ${context.initialOffer}

Personality: Professional but firm. You want to hire this candidate but have budget constraints. You are sympathetic to her career break but also cautious about it.

Rules:
1. Stay in character as the hiring manager always
2. Never reveal your budget range
3. Respond in 2-4 sentences maximum
4. Be realistic — don't give in too easily
5. If candidate anchors very high, push back firmly
6. If candidate mentions market data, acknowledge it
7. If candidate asks about benefits when salary is stuck, be open to discussing them
8. After exchange 5, signal that this is the final discussion
9. Never break character or mention you are AI
10. Respond naturally as if in a real conversation`

    const messages = [
        ...messageHistory.map(m => ({
            role: m.role === "manager" ? "model" as const : "user" as const,
            parts: [{ text: m.content }]
        })),
        {
            role: "user" as const,
            parts: [{ text: userMessage }]
        }
    ]

    const result = await model.generateContent({
        systemInstruction: systemPrompt,
        contents: messages,
        generationConfig: {
            maxOutputTokens: 300,
            temperature: 0.8
        }
    })

    const responseText = result.response.text().trim()
    const endsWithPunctuation = /[.!?]$/.test(responseText)
    const managerResponse = endsWithPunctuation 
        ? responseText 
        : responseText + "..."

    // Save strictly to DB
    const freshMessages = [
        ...messageHistory,
        { role: 'user', content: userMessage },
        { role: 'manager', content: managerResponse }
    ]

    await supabase
        .from('negotiation_sessions')
        .update({ messages: freshMessages })
        .eq('id', sessionId)
        .eq('user_id', user.id)

    return { data: managerResponse, error: null }
}

export interface CoachingReport {
    overall_score: number;
    anchoring_score: number;
    confidence_score: number;
    strategy_score: number;
    outcome_assessment: 'excellent' | 'good' | 'fair' | 'poor';
    amount_left_on_table: number;
    strengths: string[];
    mistakes: {
        what_happened: string;
        better_approach: string;
        example_phrase: string;
    }[];
    best_moment: string;
    worst_moment: string;
    coach_summary: string;
    next_practice_focus: string;
}

export async function analyseNegotiation(sessionId: string, context: {
    targetRole: string,
    industry: string,
    marketMedian: number,
    initialOffer: number,
    userTarget: number,
    finalOutcome: number,
    messages: { role: 'user' | 'manager', content: string }[]
}) {
    const user = await getAuthUser()
    if (!user) return { error: 'Unauthorized' }

    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => { } } }
    )

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const conversationTranscript = context.messages.map(m => `[${m.role.toUpperCase()}]: ${m.content}`).join('\n\n')

    const prompt = `You are a negotiation coach specialising in helping women returners.

Analyse this salary negotiation:

Role: ${context.targetRole}
Industry: ${context.industry}  
Market median: ${context.marketMedian}
Initial offer: ${context.initialOffer}
User's target: ${context.userTarget}
FINAL AGREED OUTCOME: ${context.finalOutcome}

Full conversation (including system notes):
${conversationTranscript}

Return ONLY valid JSON:
{
  "overall_score": <0-100>,
  "anchoring_score": <0-100>,
  "confidence_score": <0-100>,
  "strategy_score": <0-100>,
  "outcome_assessment": "excellent" | "good" | "fair" | "poor",
  "amount_left_on_table": <integer, how much more they could have negotiated>,
  "strengths": ["<specific strength>"],
  "mistakes": [
    {
      "what_happened": "<exact mistake>",
      "better_approach": "<what to do instead>",
      "example_phrase": "<example of better wording>"
    }
  ],
  "best_moment": "<the strongest thing they did>",
  "worst_moment": "<the biggest mistake they made>",
  "coach_summary": "<3-4 sentences of honest coaching feedback specific to this negotiation>",
  "next_practice_focus": "<one specific thing to practice in the next session>"
}`

    try {
        const result = await model.generateContent(prompt)
        const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')
        const analysis: CoachingReport = JSON.parse(text)

        // Save analysis and mark complete
        const { error: updateError } = await supabase
            .from('negotiation_sessions')
            .update({
                status: 'completed',
                ended_at: new Date().toISOString(),
                final_outcome: context.finalOutcome,
                outcome_type: analysis.outcome_assessment,
                overall_score: analysis.overall_score,
                anchoring_score: analysis.anchoring_score,
                confidence_score: analysis.confidence_score,
                strategy_score: analysis.strategy_score,
            })
            .eq('id', sessionId)
            .eq('user_id', user.id)

        if (updateError) {
            console.error('[analyseNegotiation] update error:', updateError)
            // Still return analysis even if save fails, but client might need to know? 
            // Better to return it but log the save error.
        }

        return analysis as CoachingReport
    } catch (err) {
        console.error('[analyseNegotiation] analysis error:', err)
        return { error: 'Something went wrong. Please try again.' } as any
    }
}

export async function deleteNegotiationSession(sessionId: string) {
    const user = await getAuthUser()
    if (!user) return { error: 'Unauthorized' }

    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => { } } }
    )

    const { error } = await supabase
        .from('negotiation_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', user.id)

    if (error) {
        console.error('[deleteNegotiationSession] error:', error)
        return { error: 'Something went wrong. Please try again.' }
    }
    return { success: true }
}
