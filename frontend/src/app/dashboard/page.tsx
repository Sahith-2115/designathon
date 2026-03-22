import { createClient } from '@/lib/supabase/server'
import { DashboardClient } from '@/app/dashboard/dashboard-client'
import { redirect } from 'next/navigation'
import { matchMentors } from '@/lib/mentor-matcher'

export const dynamic = "force-dynamic"

export default async function DashboardPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect("/login")

    // Run all dashboard data fetches in parallel
    const [
        { data: profile },
        { data: report },
        { data: learningPaths },
        { data: snapshots },
        { data: applications },
        { data: mentorSessions },
        { data: jobApps },
        { data: latestResume },
        { data: latestInterview }
    ] = await Promise.all([
        supabase.from('profiles').select('full_name, target_role').eq('id', user.id).single(),
        supabase.from('skill_gap_reports').select('*').eq('user_id', user.id).order('generated_at', { ascending: false }).limit(1).single(),
        supabase.from('learning_paths').select('*').eq('user_id', user.id),
        supabase.from('progress_snapshots').select('*').eq('user_id', user.id).order('snapshot_date', { ascending: false }).limit(8),
        supabase.from('job_applications').select('*').eq('user_id', user.id),
        supabase.from('mentor_sessions').select('*', { count: 'exact', head: true }).eq('user_id', user.id).in('status', ['pending', 'confirmed']),
        // Fetch job match metrics with detailed job info
        supabase
            .from('job_applications')
            .select(`
                id,
                match_score,
                status,
                jobs (
                    id,
                    title,
                    location,
                    work_mode,
                    employers (name)
                )
            `)
            .eq('user_id', user.id)
            .order('match_score', { ascending: false }),
        // Fetch latest resume ATS score
        supabase
            .from('resume_analyses')
            .select('ats_score')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .single(),
        // Fetch latest interview score
        supabase
            .from('interview_sessions')
            .select('overall_score')
            .eq('user_id', user.id)
            .eq('status', 'completed')
            .order('created_at', { ascending: false })
            .limit(1)
            .single()
    ])

    const matchedMentors = await matchMentors(user.id, supabase)

    // Simulate high matches logic (> 70% confidence interval)
    const highMatchesCount = jobApps?.filter(app => app.match_score > 70).length || 0
    const top3Matches = (jobApps as any[])?.slice(0, 3)?.map((app: any) => {
        const empName = Array.isArray(app.jobs?.employers) ? app.jobs?.employers[0]?.name : app.jobs?.employers?.name
        return {
            id: app.id,
            job_id: app.jobs?.id,
            title: app.jobs?.title,
            company: empName,
            location: app.jobs?.location,
            mode: app.jobs?.work_mode,
            score: app.match_score
        }
    }) || []

    // Recommended Mentors
    const recommendedMentors = matchedMentors.slice(0, 2)

    return (
        <DashboardClient
            profile={profile}
            latestReport={report}
            learningPaths={learningPaths || []}
            snapshots={(snapshots || []).reverse()} // Chronological for the chart
            applications={applications || []}
            upcomingSessionsCount={(mentorSessions as any)?.count || 0}
            highMatchesCount={highMatchesCount}
            topMatches={top3Matches}
            recommendedMentors={recommendedMentors}
            latestResumeScore={latestResume?.ats_score ?? null}
            latestInterviewScore={latestInterview?.overall_score ?? null}
        />
    )
}
