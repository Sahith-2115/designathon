'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateWeekStatus(learningPathId: string, newStatus: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const { error } = await supabase
        .from('learning_paths')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', learningPathId)
        .eq('user_id', user.id)

    if (error) {
        console.error('[updateWeekStatus] error:', error)
        return { error: 'Something went wrong. Please try again.' }
    }

    // Update progress snapshots
    await updateRoadmapCompletion(user.id)

    revalidatePath('/dashboard/roadmap')
    revalidatePath('/dashboard')
}

export async function addSkillToRoadmap(skillName: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    // 1. Check if already exists
    const { data: existing } = await supabase
        .from('learning_paths')
        .select('id')
        .eq('user_id', user.id)
        .eq('skill_focus', skillName)
        .single()

    if (existing) return { success: true, message: 'Already in roadmap' }

    // 2. Get next week number
    const { data: lastWeek } = await supabase
        .from('learning_paths')
        .select('week_number')
        .eq('user_id', user.id)
        .order('week_number', { ascending: false })
        .limit(1)
        .single()

    const nextWeek = (lastWeek?.week_number || 0) + 1

    // 3. Insert
    const { error } = await supabase
        .from('learning_paths')
        .insert({
            user_id: user.id,
            week_number: nextWeek,
            skill_focus: skillName,
            course_title: `Mastery of ${skillName}`,
            action_type: 'course',
            status: 'pending'
        })

    if (error) {
        console.error('[addSkillToRoadmap] error:', error)
        return { error: 'Something went wrong. Please try again.' }
    }

    await updateRoadmapCompletion(user.id)
    
    revalidatePath('/dashboard/roadmap')
    return { success: true }
}

async function updateRoadmapCompletion(userId: string) {
    const supabase = await createClient()
    
    const { data: weeks } = await supabase
        .from('learning_paths')
        .select('status')
        .eq('user_id', userId)

    if (!weeks || weeks.length === 0) return

    const completed = weeks.filter((w: any) => w.status === 'completed').length
    const percentage = Math.round((completed / weeks.length) * 100)

    const today = new Date().toISOString().split('T')[0]
    
    // Upsert snapshot for today
    const { data: existing } = await supabase
        .from('progress_snapshots')
        .select('id')
        .eq('user_id', userId)
        .eq('snapshot_date', today)
        .single()

    if (existing) {
        await supabase
            .from('progress_snapshots')
            .update({ roadmap_completion: percentage })
            .eq('id', existing.id)
    } else {
        await supabase
            .from('progress_snapshots')
            .insert({
                user_id: userId,
                snapshot_date: today,
                roadmap_completion: percentage
            })
    }
}

export async function triggerRoadmapGeneration() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    // In a real app, we might check if they have a gap report
    // For this demo, we'll manually emit the event that trigger the generator
    const { inngest } = await import('@/inngest/client')
    await inngest.send({
        name: 'gap.analysed',
        data: { user_id: user.id }
    })

    return { success: true, message: 'Generation triggered' }
}
