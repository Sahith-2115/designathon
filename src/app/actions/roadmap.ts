'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'
import { GoogleGenerativeAI } from '@google/generative-ai'

interface RoadmapItem {
    week_number: number
    skill_focus: string
    course_title: string
    course_url: string
    estimated_hours: number
    action_type: 'course' | 'networking' | 'confidence' | 'application'
}

export async function generateRoadmap() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Not authenticated' }

    const [{ data: profile }, { data: report }, { data: skills }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('skill_gap_reports').select('*').eq('user_id', user.id).order('generated_at', { ascending: false }).limit(1).single(),
        supabase.from('skills_inventory').select('skill_name').eq('user_id', user.id),
    ])

    if (!profile) return { error: 'Complete your profile first' }

    const gaps = report
        ? [...((report.critical_gaps as string[]) ?? []), ...((report.minor_gaps as string[]) ?? [])].join(', ')
        : 'general career re-entry skills'
    const skillNames = (skills ?? []).map((s) => s.skill_name).join(', ') || 'none yet'

    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

    const prompt = `You are a career coach creating a 12-week return-to-work roadmap.
Professional profile: targeting "${profile.target_role}" in "${profile.industry}", ${profile.years_experience} experience, ${profile.break_duration} career break, wants ${profile.work_preference} work.
Existing skills: ${skillNames}
Skill gaps to address: ${gaps}

Generate exactly 12 learning path items (one per week) as a JSON array. Each item:
{
  "week_number": <1-12>,
  "skill_focus": "<skill being addressed>",
  "course_title": "<realistic course or activity name>",
  "course_url": "<realistic Coursera/LinkedIn/YouTube/Udemy URL — can be plausible but not guaranteed live>",
  "estimated_hours": <integer 2-10>,
  "action_type": "course"|"networking"|"confidence"|"application"
}

Distribute action types: ~6 courses, ~2 networking, ~2 confidence, ~2 application.
Weeks 1-4: foundational skill-building. Weeks 5-8: intermediate + networking. Weeks 9-12: advanced + job applications.
Return ONLY valid JSON array, no markdown.`

    const result = await model.generateContent(prompt)
    const text = result.response.text().trim().replace(/^```json\n?/, '').replace(/\n?```$/, '')

    let items: RoadmapItem[]
    try {
        items = JSON.parse(text) as RoadmapItem[]
    } catch {
        return { error: 'AI returned invalid JSON. Please try again.' }
    }

    const svc = createServiceClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Delete old roadmap for this user
    await svc.from('learning_paths').delete().eq('user_id', user.id)

    const rows = items.map((item) => ({ ...item, user_id: user.id, status: 'pending' as const }))
    const { error } = await svc.from('learning_paths').insert(rows)
    if (error) return { error: error.message }

    revalidatePath('/dashboard/roadmap')
    return { success: true, count: rows.length }
}

export async function updateRoadmapItemStatus(
    itemId: string,
    status: 'pending' | 'in_progress' | 'completed'
) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Not authenticated' }

    const { error } = await supabase
        .from('learning_paths')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', itemId)
        .eq('user_id', user.id)

    if (error) return { error: error.message }
    revalidatePath('/dashboard/roadmap')
    return { success: true }
}
