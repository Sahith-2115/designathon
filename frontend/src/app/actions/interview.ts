'use server'

import { createClient as createServiceClient } from '@supabase/supabase-js'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { checkRateLimit } from '@/lib/rate-limit'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

// ── Auth helper ───────────────────────────────────────────────────────────────

async function getAuthUser() {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
    )
    const { data: { user } } = await supabase.auth.getUser()
    return user
}

function serviceClient() {
    return createServiceClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
}

// ── Get questions for a mode ──────────────────────────────────────────────────

export async function getInterviewQuestions(mode: 'standard' | 'gap_drill') {
    const supabase = serviceClient()

    if (mode === 'gap_drill') {
        // 3 hardest career_gap questions
        const { data, error } = await supabase
            .from('interview_questions')
            .select('*')
            .eq('category', 'career_gap')
            .in('difficulty', ['hard', 'medium'])
            .limit(3)
        if (error) {
            console.error('[getInterviewSessions] error:', error)
            return { error: "Something went wrong. Please try again.", data: null }
        }
        return { data, error: null }
    }

    // standard: 5 questions spread across categories
    const categories = ['career_gap', 'confidence', 'role_readiness', 'work_life_balance', 'leadership_after_return']
    const results: any[] = []

    for (const cat of categories) {
        const { data } = await supabase
            .from('interview_questions')
            .select('*')
            .eq('category', cat)
            .limit(1)
        if (data?.[0]) results.push(data[0])
    }

    return { data: results, error: null }
}

// ── Create session ─────────────────────────────────────────────────────────────

export async function createInterviewSession(mode: 'standard' | 'gap_drill', targetRole: string) {
    const user = await getAuthUser()
    if (!user) return { error: 'Not authenticated', data: null }

    const supabase = serviceClient()
    const { data, error } = await supabase
        .from('interview_sessions')
        .insert({ user_id: user.id, mode, target_role: targetRole, status: 'in_progress' })
        .select()
        .single()

    if (error) {
        console.error('[createInterviewSession] error:', error)
        return { error: "Something went wrong. Please try again.", data: null }
    }
    return { data, error: null }
}

// ── Save individual answer ─────────────────────────────────────────────────────

export async function saveInterviewAnswer(
    sessionId: string,
    questionId: string,
    questionText: string,
    answerText: string,
    localScore: number,
    localFlags: string[],
    wordCount: number,
    hasMetrics: boolean,
    hasGapMention: boolean,
    hasLearningMention: boolean,
    fillerCount: number
) {
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll: async () => {
                    const cookieStore = await cookies()
                    return cookieStore.getAll()
                },
                setAll: () => {},
            },
        }
    )

    const { data, error } = await supabase.from('interview_answers').insert({
        session_id: sessionId,
        question_id: questionId,
        question_text: questionText,
        answer_text: answerText,
        local_score: localScore,
        local_flags: localFlags,
        word_count: wordCount,
        has_metrics: hasMetrics,
        has_gap_mention: hasGapMention,
        has_learning_mention: hasLearningMention,
        filler_word_count: fillerCount,
    }).select()

    console.log("Answer insert result:", data)
    console.log("Answer insert error:", error)

    if (error) {
        console.error("[saveInterviewAnswer] FAILED TO SAVE ANSWER:", error)
        return { error: "Something went wrong. Please try again." }
    }
    
    return { error: null }
}

export async function deleteInterviewAnswer(sessionId: string, questionId: string) {
    const supabase = serviceClient()
    await supabase.from('interview_answers').delete()
        .eq('session_id', sessionId)
        .eq('question_id', questionId)
}


// ── Analyse session (single AI call) ──────────────────────────────────────────

export async function analyseInterview(sessionId: string) {
    const user = await getAuthUser()
    console.log("Received sessionId:", sessionId)
    console.log("Received userId:", user?.id)
    if (!user) return { error: 'Not authenticated', data: null }

    const supabase = serviceClient()

    // ── Rate Limit Check ──────────────────────────────────────────────────────
    const { allowed } = await checkRateLimit(user.id, 'interview')
    if (!allowed) {
        return { error: 'RATE_LIMIT_EXCEEDED', data: null }
    }

    // Fetch answers
    const { data: answers, error: aErr } = await supabase
        .from('interview_answers')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true })

    console.log("Answers from DB:", answers)
    console.log("DB error:", aErr)

    if (aErr || !answers?.length) return { error: 'No answers found', data: null }

    // Fetch profile
    const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, target_role, last_role, industry, break_duration, break_reason')
        .eq('id', user.id)
        .single()

    // Build transcript
    const qaTranscript = answers.map((a: any, i: number) =>
        `Q${i + 1}: ${a.question_text}\nA${i + 1}: ${a.answer_text}\nLocal flags: ${(a.local_flags || []).join(', ') || 'none'}`
    ).join('\n\n')

    // Single Gemini call
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
    const prompt = `You are a senior interview coach specialising in returnship interviews and helping women return to work after career breaks.

Candidate profile:
- Name: ${profile?.full_name || 'Candidate'}
- Target role: ${profile?.target_role || 'Not specified'}
- Previous role: ${profile?.last_role || 'Not specified'}
- Industry: ${profile?.industry || 'Not specified'}
- Break duration: ${profile?.break_duration || 'Not specified'}
- Break reason: ${profile?.break_reason || 'Not specified'}

Interview transcript:
${qaTranscript}

Analyse each answer specifically for returnship readiness. Be direct, specific, and constructive. Focus especially on gap framing and confidence.

Return ONLY valid JSON, no markdown, no code fences:
{
  "overall_score": <integer 0-100>,
  "clarity_score": <integer 0-100>,
  "confidence_score": <integer 0-100>,
  "gap_framing_score": <integer 0-100>,
  "role_readiness_score": <integer 0-100>,
  "strengths": ["<specific strength observed in their answers>"],
  "weaknesses": ["<specific weakness with exact example from their answers>"],
  "risky_phrases": [
    {
      "phrase": "<exact phrase from their answer>",
      "risk": "<why this phrase hurts in an interview>",
      "better_version": "<improved version>"
    }
  ],
  "recruiter_impression": "<2-3 sentences written as a recruiter reading these answers. Be honest about what impression this creates.>",
  "improved_answers": [
    {
      "question": "<question text>",
      "original_answer": "<their actual answer>",
      "better_answer": "<a significantly improved version>",
      "what_changed": "<specific list of improvements made>"
    }
  ],
  "next_steps": ["<specific actionable step to improve interview performance>"],
  "gap_narrative_rating": "strong" | "adequate" | "needs_work" | "concerning",
  "gap_narrative_feedback": "<specific feedback on how they explained their career break>"
}`

    let aiResult: any
    try {
        const result = await model.generateContent(prompt)
        const text = result.response.text().trim()
            .replace(/^```json\n?/, '').replace(/\n?```$/, '')
        aiResult = JSON.parse(text)
    } catch (e: any) {
        console.error('[analyseInterview] Gemini error:', e)
        return { error: 'Something went wrong. Please try again.', data: null }
    }

    // Calculate blended scores
    const localAvg = Math.round(answers.reduce((sum: number, a: any) => sum + (a.local_score || 50), 0) / answers.length)
    const finalOverall = Math.round((localAvg * 0.4) + (aiResult.overall_score * 0.6))

    // Ensure array fields are not undefined to prevent DB insert errors
    const safeResult = {
        ...aiResult,
        strengths: aiResult.strengths || [],
        weaknesses: aiResult.weaknesses || [],
        risky_phrases: aiResult.risky_phrases || [],
        improved_answers: aiResult.improved_answers || [],
        next_steps: aiResult.next_steps || [],
        recruiter_impression: aiResult.recruiter_impression || ""
    }

    // Save feedback
    const { data: feedback, error: fbErr } = await supabase
        .from('interview_feedback')
        .insert({
            session_id: sessionId,
            user_id: user.id,
            overall_score: finalOverall,
            clarity_score: safeResult.clarity_score,
            confidence_score: safeResult.confidence_score,
            gap_framing_score: safeResult.gap_framing_score,
            role_readiness_score: safeResult.role_readiness_score,
            strengths: safeResult.strengths,
            weaknesses: safeResult.weaknesses,
            risky_phrases: safeResult.risky_phrases,
            recruiter_impression: safeResult.recruiter_impression,
            improved_answers: safeResult.improved_answers,
            next_steps: safeResult.next_steps,
            gap_narrative_rating: safeResult.gap_narrative_rating,
            gap_narrative_feedback: safeResult.gap_narrative_feedback,
        })
        .select()
        .single()

    console.log("Feedback insert result:", feedback)
    console.log("Feedback insert error:", fbErr)

    if (fbErr) {
        console.error("Feedback error details:", JSON.stringify(fbErr))
        console.error('[analyseInterview] Failed to save feedback:', fbErr)
        return { error: "Something went wrong. Please try again.", data: null }
    }

    // Update session
    await supabase.from('interview_sessions').update({
        status: 'completed',
        overall_score: finalOverall,
        clarity_score: safeResult.clarity_score,
        confidence_score: safeResult.confidence_score,
        gap_framing_score: safeResult.gap_framing_score,
        role_readiness_score: safeResult.role_readiness_score,
        ended_at: new Date().toISOString(),
    }).eq('id', sessionId)

    return { data: feedback, error: null }
}

// ── Fetch past sessions ────────────────────────────────────────────────────────

export async function getInterviewSessions() {
    const user = await getAuthUser()
    if (!user) return { data: [], error: null }

    const supabase = serviceClient()
    const { data, error } = await supabase
        .from('interview_sessions')
        .select('*, interview_feedback(*)')
        .eq('user_id', user.id)
        .eq('status', 'completed')
        .order('created_at', { ascending: false })

    if (error) {
        console.error('[getInterviewQuestions] error:', error)
        return { data: [], error: "Something went wrong. Please try again." }
    }
    return { data: data || [], error: null }
}

export async function deleteInterviewSession(sessionId: string) {
    const user = await getAuthUser()
    if (!user) return { error: 'Not authenticated' }

    const supabase = serviceClient()
    
    // Defensive manual delete for child records in case cascade fails
    await supabase.from('interview_answers').delete().eq('session_id', sessionId)
    await supabase.from('interview_feedback').delete().eq('session_id', sessionId)

    const { error } = await supabase
        .from('interview_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', user.id)

    if (error) {
        console.error('[deleteInterviewSession] error:', error)
        return { error: "Something went wrong. Please try again." }
    }
    return { error: null }
}

// ── Fetch single session feedback ─────────────────────────────────────────────

export async function getSessionFeedback(sessionId: string) {
    const user = await getAuthUser()
    if (!user) return { data: null, error: 'Not authenticated' }

    const supabase = serviceClient()
    const { data, error } = await supabase
        .from('interview_feedback')
        .select('*')
        .eq('session_id', sessionId)
        .eq('user_id', user.id)
        .single()

    if (error) {
        console.error('[getLatestInterviewAnalysis] Supabase error:', error)
        return { data: null, error: "Something went wrong. Please try again." }
    }
    return { data, error: null }
}

// ── Add next step to learning_paths ───────────────────────────────────────────

export async function addNextStepToRoadmap(step: string) {
    const user = await getAuthUser()
    if (!user) return { error: 'Not authenticated' }

    const supabase = serviceClient()
    const { error } = await supabase.from('learning_paths').insert({
        user_id: user.id,
        skill_focus: 'Interview Prep',
        course_title: step.slice(0, 200),
        action_type: 'confidence',
        status: 'pending',
        course_url: null,
    })
    if (error) {
        console.error('[addNextStepToRoadmap] Supabase error:', error)
        return { error: "Something went wrong. Please try again." }
    }
    return { error: null }
}
