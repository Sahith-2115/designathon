import { inngest } from '../client'
import { createClient } from '@supabase/supabase-js'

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

    // 3. Call Gemini — no fallback, let errors propagate
    const roadmap = await step.run('generate-roadmap', async () => {
      const { GoogleGenerativeAI } = require("@google/generative-ai")
      const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY)
      const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-04-17" })

      const criticalGaps = (latestReport?.critical_gaps || [])
        .map((g: any) => g.skill || g).join(', ') || 'Not yet assessed'
      const minorGaps = (latestReport?.minor_gaps || [])
        .map((g: any) => g.skill || g).join(', ') || 'Not yet assessed'
      const strongSkills = (latestReport?.strong_skills || [])
        .map((s: any) => s.skill || s).join(', ') || 'None identified yet'

      const prompt = `You are a career coach specialising in helping women return to work after career breaks.

Create a personalised 10-week re-entry roadmap for:
- Name: ${profile.full_name}
- Target Role: ${profile.target_role}
- Industry: ${profile.industry}
- Break Duration: ${profile.break_duration}
- Available hours per week: 5

Critical skills to develop: ${criticalGaps}
Minor skills to develop: ${minorGaps}
Strong existing skills: ${strongSkills}

Return ONLY a valid JSON array of exactly 10 objects:
[{
  "week_number": <1-10>,
  "skill_focus": "<specific skill from their gaps>",
  "course_title": "<specific real course name>",
  "course_url": "<real URL or empty string>",
  "estimated_hours": <2-6>,
  "action_type": "course" | "networking" | "confidence" | "application",
  "status": "pending"
}]

Make weeks 1-2 focus on their strongest critical gaps.
Week 6 should always be a confidence or networking action.
Week 10 should always be job applications.
Courses should be real, free or low-cost resources from Coursera, LinkedIn Learning, Udemy, or similar.`

      const result = await model.generateContent(prompt)
      const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')
      return JSON.parse(text)
    })

    // 4. Insert Roadmap
    await step.run('save-roadmap', async () => {
      const rows = roadmap.map((week: any) => ({
        ...week,
        user_id,
        status: 'pending'
      }))
      const { error } = await supabase.from('learning_paths').insert(rows)
      if (error) throw error
    })

    return { success: true, weeks: roadmap.length }
  }
)
