import { createClient } from '@/lib/supabase/server'
import { JobsClient } from './jobs-client'

export default async function JobsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: jobs }, { data: employers }, { data: applications }, { data: profile }] = await Promise.all([
        supabase
            .from('jobs')
            .select('*, employers(name, logo_url, has_returnship_program, dei_score, flexible_policy, crowdsourced_rating)')
            .order('created_at', { ascending: false }),
        supabase.from('employers').select('id, name, industry'),
        supabase
            .from('job_applications')
            .select('job_id, status, match_score')
            .eq('user_id', user!.id),
        supabase.from('profiles').select('industry, work_preference, target_role').eq('id', user!.id).single(),
    ])

    // Build a saved/applied set for quick lookup
    const appliedMap = new Map(
        (applications ?? []).map((a) => [a.job_id, { status: a.status, match_score: a.match_score }])
    )

    const enrichedJobs = (jobs ?? []).map((job) => ({
        ...job,
        applicationStatus: appliedMap.get(job.id) ?? null,
        // Compute a rough match score based on profile preferences
        matchScore: appliedMap.get(job.id)?.match_score ?? computeMatchScore(job, profile),
    }))

    return <JobsClient jobs={enrichedJobs} userProfile={profile} />
}

function computeMatchScore(
    job: { industry?: string; work_mode?: string; returnship_friendly?: boolean },
    profile: { industry?: string; work_preference?: string } | null
): number {
    if (!profile) return 60
    let score = 60
    if (profile.industry && job.industry?.toLowerCase().includes(profile.industry.toLowerCase())) score += 20
    if (profile.work_preference && job.work_mode) {
        const pref = profile.work_preference.toLowerCase()
        if (pref.includes(job.work_mode.toLowerCase())) score += 10
    }
    if (job.returnship_friendly) score += 10
    return Math.min(score, 99)
}
