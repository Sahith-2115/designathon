'use server'

import { createClient } from '@/lib/supabase/server'

export async function saveAssessmentScores(payload: {
    confidence_score: number
    workplace_anxiety_score: number
    identity_score: number
    overall_readiness: number
}) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { success: false, error: 'Unauthorized' }
    }

    // 1. Insert into readiness_assessments
    const { error: assessmentError } = await supabase.from('readiness_assessments').insert({
        user_id: user.id,
        confidence_score: Math.round(payload.confidence_score),
        workplace_anxiety_score: Math.round(payload.workplace_anxiety_score),
        identity_score: Math.round(payload.identity_score),
        overall_readiness: Math.round(payload.overall_readiness)
    })

    if (assessmentError) {
        console.error('[saveAssessmentScores] error:', assessmentError)
        return { success: false, error: "Something went wrong. Please try again." }
    }

    // 2. Update today's progress_snapshot with the new confidence score
    const today = new Date().toISOString().split('T')[0]

    const { data: existing } = await supabase.from('progress_snapshots')
        .select('id').eq('user_id', user.id).eq('snapshot_date', today).single()

    if (existing) {
        await supabase.from('progress_snapshots')
            .update({ confidence_score: Math.round(payload.confidence_score) })
            .eq('id', existing.id)
    } else {
        await supabase.from('progress_snapshots').insert({
            user_id: user.id,
            snapshot_date: today,
            overall_readiness: Math.round(payload.overall_readiness), // Carry over readiness as fallback
            confidence_score: Math.round(payload.confidence_score)
        })
    }

    return { success: true }
}
