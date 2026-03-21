import { inngest } from '../client'
import { createClient } from '@supabase/supabase-js'
import { getTemplateForRole } from '@/lib/roadmap-templates'

export const roadmapGenerator = inngest.createFunction(
  { id: 'roadmap-generator', retries: 0 },
  { event: 'gap.analysed' },
  async ({ event, step }) => {
    const { user_id } = event.data
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // 1. Fetch Profile & Gap Report
    const { profile, latestReport } = await step.run('fetch-user-data', async () => {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user_id).single()
      const { data: report } = await supabase.from('skill_gap_reports').select('*').eq('user_id', user_id).order('generated_at', { ascending: false }).limit(1).single()
      return { profile, latestReport: report }
    })

    if (!profile) throw new Error('Profile not found')

    // 2. Check if roadmap exists
    const hasRoadmap = await step.run('check-existing-roadmap', async () => {
      const { count } = await supabase.from('learning_paths').select('*', { count: 'exact', head: true }).eq('user_id', user_id)
      return (count || 0) > 0
    })

    if (hasRoadmap) {
      console.log(`User ${user_id} already has a roadmap. Skipping generator.`)
      return { skipped: true, reason: 'Roadmap already exists' }
    }

    // 3. Call Gemini
    const roadmap = await step.run('generate-roadmap', async () => {
        try {
            const { GoogleGenerativeAI } = require("@google/generative-ai")
            const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY)
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-04-17" })

            const prompt = `You are a career coach for women returning to work.
            User's target role: ${profile.target_role}
            Industry: ${profile.industry}  
            Break duration: ${profile.break_duration}
            Critical gaps: ${JSON.stringify(latestReport?.critical_gaps || [])}
            Minor gaps: ${JSON.stringify(latestReport?.minor_gaps || [])}
            Available hours per week: 5
            
            Generate a 10-week re-entry roadmap.
            Return ONLY valid JSON array of exactly 10 objects:
            [{
                "week_number": number,
                "skill_focus": string,
                "course_title": string,
                "course_url": string (real URL or empty string),
                "estimated_hours": number,
                "action_type": "course" | "networking" | "confidence" | "application",
                "status": "pending"
            }]`

            const result = await model.generateContent(prompt)
            const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')
            return JSON.parse(text)
        } catch (error: any) {
            console.warn("Gemini roadmap generation failed, using template fallback:", error.message)
            const template = getTemplateForRole(profile.target_role, profile.industry)
            return template
        }
    })

    // 4. Insert Roadmap
    await step.run('save-roadmap', async () => {
      const rows = roadmap.map((week: any) => ({
        ...week,
        user_id,
        status: 'pending' // Ensure starting as pending
      }))
      const { error } = await supabase.from('learning_paths').insert(rows)
      if (error) throw error
    })

    return { success: true, weeks: roadmap.length }
  }
)
