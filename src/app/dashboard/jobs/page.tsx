import { createClient } from '@/lib/supabase/server'
import { JobMatchCard } from '@/components/jobs/job-match-card'
import { Badge } from '@/components/ui/badge'
import { Search, SlidersHorizontal, Info, Briefcase } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function JobsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect("/login")

    // Fetch user preferences
    const { data: profile } = await supabase
        .from('profiles')
        .select('work_preference')
        .eq('id', user.id)
        .single()

    // Fetch jobs matches for user
    const { data: matches, error } = await supabase
        .from('job_applications')
        .select(`
            id,
            match_score,
            skill_match,
            employer_score,
            mode_match,
            status,
            applied_at,
            jobs (
                id,
                title,
                description,
                industry,
                work_mode,
                experience_level,
                location,
                salary_range,
                returnship_friendly,
                employers (
                    id,
                    name,
                    dei_score,
                    has_returnship_program,
                    flexible_policy,
                    parental_leave_weeks,
                    crowdsourced_rating
                )
            )
        `)
        .eq('user_id', user.id)
        .order('match_score', { ascending: false })

    console.log("Matches found:", matches?.length, "Error:", error)

    return (
        <div className="space-y-8 max-w-5xl mx-auto pb-12">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Your Job Matches</h1>
                <p className="text-slate-500 mt-2 text-balance leading-relaxed">
                    We've instantly analysed your skill profile to recommend roles where you're uniquely competitive right now.
                </p>
                <div className="mt-3 inline-block bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 text-[var(--color-primary)] font-medium text-sm px-4 py-2.5 rounded-lg shadow-sm">
                    Match scores reflect your current profile. As you complete your upskilling roadmap, these scores will improve automatically.
                </div>
            </div>

            {/* Smart Job Search Bar */}
            <div className="flex gap-4 items-center">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Search custom roles (e.g., 'Senior React Engineer in Fintech')"
                        className="pl-9 h-11 border-slate-200"
                    // Add real client-side action later if needed
                    />
                </div>
                <Button variant="outline" className="h-11">
                    <SlidersHorizontal className="w-4 h-4 mr-2" />
                    Filters
                </Button>
            </div>

            {/* AI Insight Bar */}
            {profile?.work_preference && (
                <div className="flex items-start gap-3 bg-[var(--color-primary)]/5 border border-[var(--color-primary)]/10 p-4 rounded-xl">
                    <Info className="w-5 h-5 text-[var(--color-primary)] flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-medium text-slate-900">Personalized for you</p>
                        <p className="text-sm text-slate-600 mt-0.5">We're heavily weighting roles offering <span className="font-semibold text-[var(--color-primary)]">{profile.work_preference}</span> work arrangements based on your onboarding preferences.</p>
                    </div>
                </div>
            )}

            {/* Filters row mockup */}
            <div className="flex flex-wrap gap-2">
                <Badge variant="default" className="bg-slate-900 text-white hover:bg-slate-800 cursor-pointer shadow-sm">All matches (default)</Badge>
                <Badge variant="secondary" className="bg-slate-100/70 text-slate-600 hover:bg-slate-200 cursor-pointer border-slate-200">70%+ Excellent match</Badge>
                <Badge variant="secondary" className="bg-slate-100/70 text-slate-600 hover:bg-slate-200 cursor-pointer border-slate-200">55%+ Strong match</Badge>
                <Badge variant="secondary" className="bg-slate-100/70 text-slate-600 hover:bg-slate-200 cursor-pointer border-slate-200">40%+ Good match</Badge>
            </div>

            {/* Match List */}
            <div className="space-y-4">
                {(!matches || matches.length === 0) ? (
                    <div className="py-20 text-center border-2 border-dashed border-slate-200 rounded-2xl">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Briefcase className="w-8 h-8 text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 mb-1">No matches found yet</h3>
                        <p className="text-sm text-slate-500 max-w-sm mx-auto">
                            Ensure you've completed your skill gap analysis. Our matcher runs automatically in the background.
                        </p>
                    </div>
                ) : (
                    matches.map((app: any) => (
                        <JobMatchCard
                            key={app.id}
                            applicationId={app.id}
                            job={app.jobs}
                            matchScore={app.match_score || 0}
                            skillScore={app.skill_match || 0}
                            employerScore={app.employer_score || 0}
                            modeMatch={app.mode_match || 0}
                            status={app.status}
                            userId={user.id}
                        />
                    ))
                )}
            </div>
        </div>
    )
}
