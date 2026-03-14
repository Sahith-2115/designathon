import { createClient } from '@/lib/supabase/server'
import { Sparkles, TrendingUp, BookOpen, Briefcase } from 'lucide-react'

export default async function DashboardPage() {
    const supabase = await createClient()
    const {
        data: { user },
    } = await supabase.auth.getUser()

    const { data: profile } = user
        ? await supabase.from('profiles').select('full_name, target_role, industry').eq('id', user.id).single()
        : { data: null }

    const firstName = profile?.full_name?.split(' ')[0] ?? 'there'

    const STAT_CARDS = [
        { label: 'Readiness Score', value: '–', sub: 'Complete your assessment', icon: TrendingUp, color: 'oklch(0.55_0.22_300)' },
        { label: 'Skills Mapped', value: '–', sub: 'Skills analysis pending', icon: Sparkles, color: 'oklch(0.55_0.22_260)' },
        { label: 'Roadmap Items', value: '–', sub: 'Generate your roadmap', icon: BookOpen, color: 'oklch(0.5_0.18_200)' },
        { label: 'Job Matches', value: '–', sub: 'Matches loading soon', icon: Briefcase, color: 'oklch(0.5_0.18_150)' },
    ]

    return (
        <div className="min-h-screen p-6 md:p-8">
            {/* Welcome header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">
                    Welcome back, {firstName} 👋
                </h1>
                <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">
                    {profile?.target_role
                        ? `Your journey to ${profile.target_role} continues here.`
                        : 'Your career comeback dashboard is ready.'}
                </p>
            </div>

            {/* Stats grid */}
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {STAT_CARDS.map((card) => {
                    const Icon = card.icon
                    return (
                        <div
                            key={card.label}
                            className="rounded-xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <p className="text-xs font-medium text-[oklch(0.6_0.03_280)]">{card.label}</p>
                                    <p className="mt-1 text-3xl font-bold text-[oklch(0.2_0.05_280)]">{card.value}</p>
                                    <p className="mt-1 text-xs text-[oklch(0.65_0.03_280)]">{card.sub}</p>
                                </div>
                                <div
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
                                    style={{ background: `${card.color}22` }}
                                >
                                    <Icon className="h-5 w-5" style={{ color: card.color }} />
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Getting started panel */}
            <div className="rounded-2xl border border-[oklch(0.88_0.08_300)] bg-gradient-to-br from-[oklch(0.97_0.04_300)] to-[oklch(0.97_0.03_260)] p-7">
                <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] shadow-lg shadow-[oklch(0.55_0.22_300/0.3)]">
                        <Sparkles className="h-6 w-6 text-white" />
                    </div>
                    <div>
                        <h2 className="text-base font-semibold text-[oklch(0.25_0.08_280)]">
                            Your profile is live — AI is working in the background
                        </h2>
                        <p className="mt-1 text-sm text-[oklch(0.5_0.05_280)]">
                            ReEntry is analysing your career break activities and mapping them to professional skills.
                            In a few moments, your Skill Analysis page will show the results — including skills you
                            didn&apos;t even know you had.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {['Run Skill Gap Analysis →', 'Browse Job Matches →', 'Find a Mentor →'].map((cta) => (
                                <span
                                    key={cta}
                                    className="rounded-full border border-[oklch(0.85_0.1_300)] bg-white px-4 py-1.5 text-xs font-semibold text-[oklch(0.45_0.15_300)] shadow-sm hover:bg-[oklch(0.97_0.04_300)] cursor-pointer transition-colors"
                                >
                                    {cta}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
