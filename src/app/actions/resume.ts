'use server'

import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

// ── Helper: get current user ──────────────────────────────────────────────────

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

// ── Text Extraction ───────────────────────────────────────────────────────────

async function extractText(buffer: Buffer, mimeType: string): Promise<string> {
    if (mimeType === 'application/pdf' || mimeType === 'pdf') {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const pdfParse = require('pdf-parse')
        const data = await pdfParse(buffer)
        return data.text
    } else {
        // DOCX
        const mammoth = await import('mammoth')
        const result = await mammoth.extractRawText({ buffer })
        return result.value
    }
}

// ── Gemini Analysis ───────────────────────────────────────────────────────────

async function analyseWithGemini(resumeText: string, profile: any) {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const prompt = `You are an expert ATS (Applicant Tracking System) specialist and career coach who helps women returning to work after career breaks.

Analyse this resume for ATS compatibility and career gap issues:

RESUME TEXT:
${resumeText.slice(0, 6000)}

USER CONTEXT:
- Target Role: ${profile?.target_role || 'Not specified'}
- Industry: ${profile?.industry || 'Not specified'}
- Career Break Duration: ${profile?.break_duration || 'Not specified'}

Provide a detailed analysis. Return ONLY valid JSON (no markdown, no code fences):
{
  "ats_score": <integer 0-100>,
  "gap_risk_level": "low" | "medium" | "high",
  "summary": "<2-3 sentence overall assessment>",
  "red_flags": [
    {
      "type": "employment_gap" | "format_issue" | "keyword_missing" | "date_format" | "unexplained_break",
      "severity": "critical" | "moderate" | "minor",
      "original_text": "<the problematic text from resume>",
      "issue": "<what the ATS will flag>",
      "rewrite": "<specific improved version to replace it>"
    }
  ],
  "missing_keywords": [
    {
      "keyword": "<important keyword for their target role>",
      "why_important": "<why ATS looks for this>",
      "where_to_add": "<which section to add it>"
    }
  ],
  "gap_reframe_suggestions": [
    {
      "original": "<how gap currently appears on resume>",
      "rewritten": "<professional reframe that passes ATS>",
      "explanation": "<why this version works better>"
    }
  ],
  "strengths": ["<what the resume does well for ATS>"],
  "quick_wins": ["<specific small change with big ATS impact>"]
}`

    const result = await model.generateContent(prompt)
    const text = result.response.text().trim()
        .replace(/^```json\n?/, '').replace(/\n?```$/, '')
    return JSON.parse(text)
}

// ── Main Server Action ────────────────────────────────────────────────────────

export async function uploadAndAnalyseResume(formData: FormData) {
    const user = await getAuthUser()
    if (!user) return { error: 'Not authenticated' }

    const file = formData.get('resume') as File
    if (!file) return { error: 'No file provided' }

    // Validate file type
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    const isPdf = file.type === 'application/pdf' || file.name.endsWith('.pdf')
    const isDocx = file.type === allowedTypes[1] || file.name.endsWith('.docx')
    if (!isPdf && !isDocx) return { error: 'Only PDF and DOCX files are accepted' }
    if (file.size > 5 * 1024 * 1024) return { error: 'File must be under 5MB' }

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Upload to Supabase Storage
    const ext = isPdf ? 'pdf' : 'docx'
    const storagePath = `${user.id}/resume.${ext}`
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const { error: uploadError } = await supabase.storage
        .from('resumes')
        .upload(storagePath, buffer, {
            contentType: file.type,
            upsert: true,
        })

    if (uploadError) {
        console.error('Storage upload error:', uploadError)
        return { error: `Upload failed: ${uploadError.message}` }
    }

    const { data: { publicUrl } } = supabase.storage.from('resumes').getPublicUrl(storagePath)

    // Extract text
    let resumeText: string
    try {
        resumeText = await extractText(buffer, isPdf ? 'pdf' : 'docx')
    } catch (e: any) {
        console.error('Text extraction error:', e)
        return { error: 'Could not extract text from file. Please ensure the file is not password-protected.' }
    }

    if (!resumeText || resumeText.trim().length < 50) {
        return { error: 'Could not read text from the file. Please try a text-based PDF.' }
    }

    // Fetch profile for context
    const { data: profile } = await supabase
        .from('profiles')
        .select('target_role, industry, break_duration')
        .eq('id', user.id)
        .single()

    // Analyse with Gemini
    let analysis: any
    try {
        analysis = await analyseWithGemini(resumeText, profile)
    } catch (e: any) {
        console.error('Gemini analysis error:', e)
        return { error: 'AI analysis failed. Please try again in a few moments.' }
    }

    // Save to DB
    const { data: saved, error: dbError } = await supabase
        .from('resume_analyses')
        .insert({
            user_id: user.id,
            file_url: publicUrl,
            file_name: file.name,
            ats_score: analysis.ats_score,
            gap_risk_level: analysis.gap_risk_level,
            analysis_result: analysis,
        })
        .select()
        .single()

    if (dbError) {
        console.error('DB save error:', dbError)
        return { error: 'Analysis complete but failed to save results.' }
    }

    return { success: true, analysis: saved }
}

// ── Fetch latest analysis for current user ────────────────────────────────────

export async function getLatestResumeAnalysis() {
    const user = await getAuthUser()
    if (!user) return null

    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    const { data } = await supabase
        .from('resume_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

    return data
}
