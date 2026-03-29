'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { inngest } from '@/inngest/client'

const profileSchema = z.object({
    full_name: z.string().min(2),
    last_role: z.string().min(1),
    industry: z.string().min(1),
    years_experience: z.string().min(1),
    target_role: z.string().min(1),
    work_preference: z.string().min(1),
    break_duration: z.string().min(1),
    break_reason: z.string().min(1),
    break_activities: z.string().min(10),
    proud_of: z.string().optional(),
    selected_skills: z.array(z.object({
        name: z.string(),
        is_custom: z.boolean(),
    })).min(3, 'Please select at least 3 skills'),
})

export type ProfilePayload = z.infer<typeof profileSchema>

export async function saveProfile(payload: ProfilePayload) {
    const parsed = profileSchema.safeParse(payload)
    if (!parsed.success) {
        return { error: parsed.error.issues[0]?.message ?? 'Validation failed' }
    }

    const supabase = await createClient()
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
        return { error: 'Not authenticated' }
    }

    const {
        full_name,
        last_role,
        industry,
        years_experience,
        target_role,
        work_preference,
        break_duration,
        break_reason,
        break_activities,
        proud_of,
        selected_skills,
    } = parsed.data

    // Combine break_activities with proud_of for richer context
    const combinedActivities = proud_of
        ? `${break_activities}\n\nMost proud of: ${proud_of}`
        : break_activities

    // Upsert profile row
    const { error: profileError } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name,
        last_role,
        industry,
        years_experience,
        target_role,
        work_preference,
        break_duration,
        break_reason,
        break_activities: combinedActivities,
        onboarding_complete: true,
        updated_at: new Date().toISOString(),
    })

    if (profileError) {
        console.error('[saveProfile] error:', profileError)
        return { error: "Something went wrong. Please try again." }
    }

    // Insert pre-break skills
    if (selected_skills.length > 0) {
        const skillRows = selected_skills.map((s) => ({
            user_id: user.id,
            skill_name: s.name,
            proficiency: 'intermediate' as const,
            last_used: 'Before career break',
            source: s.is_custom ? ('pre_break_custom' as const) : ('pre_break' as const),
        }))

        const { error: skillsError } = await supabase
            .from('skills_inventory')
            .insert(skillRows)

        if (skillsError) {
            console.error('[saveProfile] skills insert error:', skillsError)
            // Non-fatal — continue
        }
    }

    // Fire Inngest background job
    await inngest.send({
        name: 'profile.created',
        data: { user_id: user.id, break_activities: combinedActivities },
    })

    redirect('/dashboard?onboarded=true')
}
