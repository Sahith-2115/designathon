'use server'

import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { checkRateLimit } from '@/lib/rate-limit'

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

function stripContactInfo(text: string): string {
  return text
    // Remove email addresses
    .replace(
      /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, 
      "[EMAIL REDACTED]"
    )
    // Remove phone numbers (various formats)
    .replace(
      /(\+\d{1,3}[\s.-])?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/g,
      "[PHONE REDACTED]"
    )
    .replace(
      /(\+91[\s.-])?\d{10}/g,
      "[PHONE REDACTED]"
    )
    // Remove physical addresses (street numbers)
    .replace(
      /\d+\s+[A-Z][a-z]+\s+(Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Way|Place|Pl)/g,
      "[ADDRESS REDACTED]"
    )
    // Remove LinkedIn URLs
    .replace(
      /linkedin\.com\/in\/[a-zA-Z0-9-]+/g,
      "[LINKEDIN REDACTED]"
    )
    // Remove GitHub URLs
    .replace(
      /github\.com\/[a-zA-Z0-9-]+/g,
      "[GITHUB REDACTED]"
    )
    // Remove personal website URLs
    .replace(
      /https?:\/\/(?!www\.coursera|www\.udemy|university)[^\s]+/g,
      "[URL REDACTED]"
    )
    // Remove Aadhar numbers (12 digit Indian ID)
    .replace(/\d{4}\s\d{4}\s\d{4}/g, "[ID REDACTED]")
    // Remove PAN numbers
    .replace(/[A-Z]{5}[0-9]{4}[A-Z]{1}/g, "[PAN REDACTED]")
}

async function analyseWithGemini(resumeText: string, profile: any) {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

    const prompt = `You are a senior ATS specialist and technical recruiter with 15 years experience screening resumes at top tech companies. You specialize in detecting disguised career gaps and helping women returners craft ATS-optimized resumes.

Analyse this resume with extreme precision:

RESUME TEXT:
${resumeText.slice(0, 7000)}

USER CONTEXT:
- Target Role: ${profile?.target_role || 'Not specified'}
- Industry: ${profile?.industry || 'Not specified'}
- Career Break Duration: ${profile?.break_duration || 'Not specified'}
- Break Reason: ${profile?.break_reason || 'Not specified'}

CRITICAL INSTRUCTIONS:
1. Be specific — never say "summary is too generic". Always explain WHY it fails ATS with exact signals.
2. Detect ALL gap patterns including disguised gaps:
   - Explicit gap: clear date range with no employer
   - Hidden gap: dates that don't add up or overlap
   - Disguised consulting: "freelance/consulting" with no named clients, no measurable outcomes, no links
   - Disguised projects: "personal projects" or "independent work" with vague descriptions
   - Continuous career: no gaps detected
3. Score each component separately.
4. Provide confidence levels for gap detection.
5. Give recruiter perspective on each red flag.
6. Show before AND after ATS score estimate.

Return ONLY valid JSON, no markdown, no code fences:
{
  "ats_score": <integer 0-100, current score>,
  "ats_score_after_fixes": <integer 0-100, estimated score if all fixes applied>,
  "gap_pattern": "explicit_gap" | "hidden_gap" | "disguised_consulting" | "disguised_projects" | "continuous_career",
  "gap_risk_level": "low" | "medium" | "high" | "critical",
  "gap_confidence": <integer 0-100, confidence % that a gap exists>,
  "score_breakdown": {
    "keyword_score": <0-100>,
    "experience_score": <0-100>,
    "gap_risk_score": <0-100>,
    "formatting_score": <0-100>,
    "seniority_signals_score": <0-100>
  },
  "summary": "<3-4 sentences. Be specific about WHY each issue fails ATS. Reference seniority signals, ownership keywords, measurable impact.>",
  "recruiter_perspective": "<2-3 sentences written from a recruiter's point of view about how they would read this resume and what they would flag.>",
  "red_flags": [
    {
      "type": "employment_gap" | "format_issue" | "keyword_missing" | "date_format" | "disguised_gap" | "weak_impact" | "missing_seniority_signal",
      "severity": "critical" | "moderate" | "minor",
      "original_text": "<exact text from resume>",
      "issue": "<specific explanation of WHY this fails ATS, referencing the exact mechanism>",
      "recruiter_read": "<how a recruiter interprets this specific text>",
      "rewrites": {
        "conservative": "<safe, minimal change rewrite>",
        "strong": "<confident, optimised rewrite>",
        "aggressive": "<maximum impact, senior positioning rewrite>"
      },
      "ats_impact": "<estimated score improvement e.g. +8 points>"
    }
  ],
  "gap_analysis": {
    "pattern_detected": "<name of pattern>",
    "confidence": <0-100>,
    "evidence": "<specific text from resume that indicates this gap pattern>",
    "date_anomalies": ["<any date ranges that don't add up or are suspicious>"],
    "recruiter_flag": "<exactly what a recruiter would note about this gap>",
    "reframes": [
      {
        "original": "<how gap currently appears>",
        "conservative": "<minimal reframe>",
        "strong": "<confident professional reframe>",
        "aggressive": "<maximum impact reframe>",
        "explanation": "<why each version works>"
      }
    ]
  },
  "missing_keywords": [
    {
      "keyword": "<keyword>",
      "why_important": "<specific ATS weighting reason for their target role>",
      "where_to_add": "<exact section>",
      "example_usage": "<example sentence using this keyword naturally>"
    }
  ],
  "score_breakdown_explanation": {
    "keyword_score": "<why this score, what's missing>",
    "experience_score": "<why this score>",
    "gap_risk_score": "<why this score>",
    "formatting_score": "<why this score>",
    "seniority_signals_score": "<which signals present, which missing>"
  },
  "strengths": ["<specific strength with explanation of ATS value>"],
  "quick_wins": [
    {
      "action": "<specific action>",
      "estimated_score_gain": <integer, points gained>,
      "effort": "low" | "medium" | "high"
    }
  ]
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

    // ── Rate Limit Check ──────────────────────────────────────────────────────
    const { allowed } = await checkRateLimit(user.id, 'resume')
    if (!allowed) {
        return { error: 'RATE_LIMIT_EXCEEDED' }
    }

    const file = formData.get('resume') as File
    if (!file) return { error: 'No file provided' }

    // Validate file type
    const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB
    const ALLOWED_TYPES = [
        "application/pdf",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]

    if (file.size > MAX_FILE_SIZE) {
        return { error: "File too large. Maximum size is 5MB." }
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
        return { error: "Invalid file type. Only PDF and DOCX allowed." }
    }

    const isPdf = file.type === 'application/pdf'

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
        console.error('[uploadAndAnalyseResume] Storage upload error:', uploadError)
        return { error: "Something went wrong. Please try again." }
    }

    const { data: signedUrlData, error: signedUrlError } = await supabase.storage
        .from('resumes')
        .createSignedUrl(storagePath, 3600)

    const fileUrl = signedUrlError ? null : signedUrlData.signedUrl

    // Extract text
    let resumeText: string
    try {
        resumeText = await extractText(buffer, isPdf ? 'pdf' : 'docx')
    } catch (e: any) {
        console.error('[uploadAndAnalyseResume] Text extraction error:', e)
        return { error: 'Something went wrong. Please try again.' }
    }

    if (!resumeText || resumeText.trim().length < 50) {
        return { error: 'Could not read text from the file. Please try a text-based PDF.' }
    }

    // Fetch profile for context (include break_reason)
    const { data: profile } = await supabase
        .from('profiles')
        .select('target_role, industry, break_duration, break_reason')
        .eq('id', user.id)
        .single()

    // Analyse with Gemini
    let analysis: any
    try {
        const sanitizedText = stripContactInfo(resumeText)
        console.log("Resume text extracted, length:", sanitizedText.length, "characters")
        analysis = await analyseWithGemini(sanitizedText, profile)
    } catch (e: any) {
        console.error('[uploadAndAnalyseResume] Gemini analysis error:', e)
        return { error: 'Something went wrong. Please try again.' }
    }

    // Save to DB
    const { data: saved, error: dbError } = await supabase
        .from('resume_analyses')
        .insert({
            user_id: user.id,
            file_url: fileUrl,
            file_name: file.name,
            ats_score: analysis.ats_score,
            gap_risk_level: analysis.gap_risk_level,
            analysis_result: analysis,
        })
        .select()
        .single()

    if (dbError) {
        console.error('[uploadAndAnalyseResume] DB save error:', dbError)
        return { error: 'Something went wrong. Please try again.' }
    }

    // Security: Immediately delete the file from Supabase Storage
    const { error: deleteError } = await supabase
        .storage
        .from("resumes")
        .remove([storagePath])

    if (deleteError) {
        console.error("[uploadAndAnalyseResume] Failed to delete resume file:", deleteError)
        // Non-critical, scheduled cleanup will catch it
    } else {
        // Update to set file_url to null after successful deletion
        await supabase
            .from("resume_analyses")
            .update({ file_url: null })
            .eq("id", saved.id)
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
