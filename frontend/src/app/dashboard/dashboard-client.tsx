'use client'

import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
    LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts'
import {
    TrendingUp, Target, Briefcase, Calendar, ChevronRight, CheckCircle2,
    MapPin, Clock, ArrowRight, Activity, Sparkles, Users, FileSearch, MessageSquare
} from 'lucide-react'
import { Button } from '@/components/ui/button'

// ── Types ──────────────────────────────────────────────────────────────────────

interface DashboardProps {
    profile: any
    latestReport: any
    learningPaths: any[]
    snapshots: any[]
    applications: any[]
    upcomingSessionsCount: number
    highMatchesCount: number
    topMatches: any[]
    recommendedMentors: any[]
    latestResumeScore?: number | null
    latestInterviewScore?: number | null
}

// ── Metric Card ───────────────────────────────────────────────────────────────

function MetricCard({ title, value, icon: Icon, trend, colorClass }: any) {
    return (
        <div className="flex flex-col justify-between rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm font-semibold text-[oklch(0.45_0.05_280)]">{title}</p>
                    <p className="mt-1 text-3xl font-black text-[oklch(0.2_0.05_280)]">{value}</p>
                </div>
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", colorClass)}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
            {trend && (
                <div className="mt-4 flex items-center gap-1.5 text-xs font-medium">
                    <TrendingUp className={cn("h-3.5 w-3.5", trend > 0 ? "text-emerald-500" : "text-amber-500")} />
                    <span className={trend > 0 ? "text-emerald-700" : "text-amber-700"}>
                        {trend > 0 ? '+' : ''}{trend}% vs last week
                    </span>
                </div>
            )}
        </div>
    )
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function DashboardClient({
    profile, latestReport, learningPaths, snapshots,
    applications, upcomingSessionsCount, highMatchesCount, topMatches, recommendedMentors, latestResumeScore, latestInterviewScore
}: DashboardProps) {
    const router = useRouter()

    const userName = profile?.full_name?.split(' ')[0] || 'there'
    const targetRole = profile?.target_role || 'your next role'

    // Calculate metrics
    const cScore = latestReport?.overall_score ?? 0
    const completedPaths = learningPaths.filter(p => p.status === 'completed').length
    const totalPaths = learningPaths.length || 1 // avoid div/0
    const pathProgress = Math.round((completedPaths / totalPaths) * 100)
    const sessionsCount = upcomingSessionsCount

    // Trend calc
    let trend = null
    if (snapshots.length >= 2) {
        const current = snapshots[snapshots.length - 1].overall_readiness || 0
        const prev = snapshots[snapshots.length - 2].overall_readiness || 0
        if (prev > 0) trend = Math.round(((current - prev) / prev) * 100)
    }

    // Activity Feed
    const recentActivity = useMemo(() => {
        const acts: any[] = []
        learningPaths.filter(p => p.status === 'completed').forEach(p => {
            acts.push({ type: 'learning', title: `Completed: ${p.course_title}`, date: p.updated_at, icon: CheckCircle2, color: 'text-emerald-500 bg-emerald-50' })
        })
        applications.forEach(a => {
            acts.push({ type: 'job', title: `Applied to a matched role`, date: a.applied_at || a.created_at, icon: Briefcase, color: 'text-blue-500 bg-blue-50' })
        })
        return acts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5)
    }, [learningPaths, applications])

    // Chart Data Preparation
    const trendData = snapshots.map(s => ({
        date: new Date(s.snapshot_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        score: s.overall_readiness || 0
    }))

    const breakdownData = latestReport ? [
        { name: 'Core', value: latestReport.skills_coverage?.core_skills || 0, fill: 'oklch(0.55 0.22 300)' },
        { name: 'Tech', value: latestReport.skills_coverage?.technical || 0, fill: 'oklch(0.65 0.15 250)' },
        { name: 'Lead', value: latestReport.skills_coverage?.leadership || 0, fill: 'oklch(0.7 0.18 160)' },
    ] : []

    // Gaps Ticker
    const gapsTickers = [
        ...(latestReport?.critical_gaps || []).map((g: any) => ({ ...g, type: 'critical' })),
        ...(latestReport?.minor_gaps || []).map((g: any) => ({ ...g, type: 'minor' })),
        ...(latestReport?.strong_skills || []).map((g: any) => ({ ...g, type: 'strong' }))
    ]

    return (
        <div className="min-h-screen space-y-8 p-6 md:p-8">

            {/* ── Top Row ──────────────────────────────────────────────────────────── */}
            <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-[oklch(0.55_0.05_280)]">
                        <Calendar className="h-4 w-4" />
                        <span className="text-xs font-semibold uppercase tracking-wider">
                            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
                        </span>
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-[oklch(0.2_0.05_280)]">
                        Welcome back, {userName}.
                    </h1>
                    <p className="mt-1 text-sm font-medium text-[oklch(0.45_0.1_280)]">
                        {cScore >= 70 ? "You're building strong momentum for your return." :
                            cScore >= 40 ? "Steady progress on bridging those gaps." :
                                "Let's map out your return journey today."}
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-[oklch(0.88_0.08_300)] bg-[oklch(0.97_0.03_300)] px-4 py-1.5 shadow-sm">
                    <Target className="h-4 w-4 text-[oklch(0.55_0.22_300)]" />
                    <span className="text-sm font-semibold text-[oklch(0.35_0.15_300)]">Targeting: {targetRole}</span>
                </div>
            </div>

            {/* ── Metric Cards ─────────────────────────────────────────────────────── */}
            <div
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 cursor-pointer"
            >
                <div onClick={() => router.push('/dashboard/assessment')}>
                    <MetricCard
                        title="Overall Readiness" value={cScore} icon={Activity} trend={trend}
                        colorClass="bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-white shadow-inner"
                    />
                </div>
                <div onClick={() => router.push('/dashboard/roadmap')}>
                    <MetricCard
                        title="Roadmap Progress" value={`${pathProgress}%`} icon={CheckCircle2}
                        colorClass="bg-blue-100 text-blue-600 border border-blue-200"
                    />
                </div>
                <div onClick={() => router.push('/dashboard/jobs')}>
                    <MetricCard
                        title="High Match Jobs" value={highMatchesCount} icon={Briefcase}
                        colorClass="bg-blue-100 text-blue-600 border border-blue-200"
                    />
                </div>
                <div onClick={() => router.push('/dashboard/mentorship/sessions')}>
                    <MetricCard
                        title="Upcoming Sessions" value={sessionsCount} icon={Calendar}
                        colorClass="bg-[oklch(0.95_0.05_300)] text-[oklch(0.55_0.22_300)] border border-[oklch(0.88_0.08_300)]"
                    />
                </div>
            </div>

            {/* ── Main Layout ──────────────────────────────────────────────────────── */}
            <div className="grid gap-6 lg:grid-cols-3">

                {/* Left Col (Charts) */}
                <div className="space-y-6 lg:col-span-2">

                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6 shadow-sm">
                        <h3 className="mb-6 text-base font-bold text-[oklch(0.25_0.05_280)]">Readiness Trend</h3>
                        <div className="h-64">
                            {trendData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={trendData}>
                                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="oklch(0.95 0.02 280)" />
                                        <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'oklch(0.55 0.05 280)' }} dy={10} />
                                        <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'oklch(0.55 0.05 280)' }} domain={[0, 100]} dx={-10} />
                                        <Tooltip
                                            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.08)' }}
                                            cursor={{ stroke: 'oklch(0.9 0.02 280)', strokeWidth: 2 }}
                                        />
                                        <Line
                                            type="monotone" dataKey="score"
                                            stroke="url(#colorGradient)" strokeWidth={4}
                                            dot={{ r: 4, fill: 'white', strokeWidth: 2 }}
                                            activeDot={{ r: 6, strokeWidth: 0 }}
                                        />
                                        <defs>
                                            <linearGradient id="colorGradient" x1="0" y1="0" x2="1" y2="0">
                                                <stop offset="0%" stopColor="oklch(0.45 0.25 260)" />
                                                <stop offset="100%" stopColor="oklch(0.55 0.22 300)" />
                                            </linearGradient>
                                        </defs>
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-full items-center justify-center text-sm text-slate-400">Not enough data to graph trends yet.</div>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6 shadow-sm">
                        <h3 className="mb-6 text-base font-bold text-[oklch(0.25_0.05_280)]">Skill Dimension Focus</h3>
                        <div className="h-56">
                            {breakdownData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={breakdownData} layout="vertical" margin={{ left: 0, right: 20 }}>
                                        <CartesianGrid strokeDasharray="4 4" horizontal={false} stroke="oklch(0.95 0.02 280)" />
                                        <XAxis type="number" domain={[0, 100]} hide />
                                        <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 600, fill: 'oklch(0.35 0.05 280)' }} width={50} />
                                        <Tooltip cursor={{ fill: 'oklch(0.98 0.02 280)' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }} />
                                        <Bar dataKey="value" radius={[0, 6, 6, 0]} barSize={24} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex h-full items-center justify-center text-sm text-slate-400">Waiting for skill analysis to complete.</div>
                            )}
                        </div>
                    </div>

                </div>

                {/* Right Col (Actions & Feed) */}
                <div className="space-y-6">

                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm">
                        <h3 className="mb-4 text-sm font-bold text-[oklch(0.25_0.05_280)]">Quick Actions</h3>
                        <div className="space-y-2">
                            <button onClick={() => router.push('/dashboard/skills')} className="group flex w-full items-center justify-between rounded-xl border border-[oklch(0.92_0.02_280)] p-3 shadow-sm transition-all hover:border-[oklch(0.55_0.22_300)] hover:bg-[oklch(0.98_0.02_300)]">
                                <span className="text-sm font-semibold text-[oklch(0.35_0.05_280)] group-hover:text-[oklch(0.45_0.15_300)]">View Skill Analysis</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[oklch(0.55_0.22_300)]" />
                            </button>
                            <button onClick={() => router.push('/dashboard/jobs')} className="group flex w-full items-center justify-between rounded-xl border border-[oklch(0.92_0.02_280)] p-3 shadow-sm transition-all hover:border-[oklch(0.55_0.22_300)] hover:bg-[oklch(0.98_0.02_300)]">
                                <span className="text-sm font-semibold text-[oklch(0.35_0.05_280)] group-hover:text-[oklch(0.45_0.15_300)]">Browse Job Matches</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[oklch(0.55_0.22_300)]" />
                            </button>
                            <button onClick={() => router.push('/dashboard/mentors')} className="group flex w-full items-center justify-between rounded-xl border border-[oklch(0.92_0.02_280)] p-3 shadow-sm transition-all hover:border-[oklch(0.55_0.22_300)] hover:bg-[oklch(0.98_0.02_300)]">
                                <span className="text-sm font-semibold text-[oklch(0.35_0.05_280)] group-hover:text-[oklch(0.45_0.15_300)]">Find a Mentor</span>
                                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[oklch(0.55_0.22_300)]" />
                            </button>
                            <button onClick={() => router.push('/dashboard/assessment')} className="group relative overflow-hidden flex w-full items-center justify-between rounded-xl border border-[oklch(0.88_0.08_300)] bg-gradient-to-r from-[oklch(0.97_0.03_300)] to-white p-3 shadow-sm transition-all hover:shadow-md">
                                <span className="text-sm font-bold text-[oklch(0.45_0.15_300)]">Take Readiness Assessment</span>
                                <ArrowRight className="h-4 w-4 text-[oklch(0.55_0.22_300)]" />
                            </button>
                            <button onClick={() => router.push('/dashboard/resume')} className="group flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 shadow-sm transition-all hover:border-amber-300 hover:bg-amber-50">
                                <div className="flex items-center gap-2">
                                    <FileSearch className="h-4 w-4 text-amber-500" />
                                    <span className="text-sm font-semibold text-slate-700 group-hover:text-amber-700">Gap-Proof Your Resume</span>
                                </div>
                                {latestResumeScore != null ? (
                                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">ATS {latestResumeScore}</span>
                                ) : (
                                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-amber-500" />
                                )}
                            </button>
                            <button onClick={() => router.push('/dashboard/interview')} className="group flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 shadow-sm transition-all hover:border-[oklch(0.7_0.1_260)] hover:bg-[oklch(0.97_0.03_260)]">
                                <div className="flex items-center gap-2">
                                    <MessageSquare className="h-4 w-4 text-[oklch(0.5_0.22_260)]" />
                                    <span className="text-sm font-semibold text-slate-700 group-hover:text-[oklch(0.4_0.15_260)]">Practice Interview</span>
                                </div>
                                {latestInterviewScore != null ? (
                                    <span className="rounded-full bg-[oklch(0.93_0.05_260)] px-2.5 py-0.5 text-xs font-bold text-[oklch(0.4_0.15_260)]">Score {latestInterviewScore}</span>
                                ) : (
                                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[oklch(0.55_0.22_260)]" />
                                )}
                            </button>
                            <button onClick={() => router.push('/dashboard/negotiate')} className="group flex w-full items-center justify-between rounded-xl border border-slate-200 p-3 shadow-sm transition-all hover:border-[oklch(0.7_0.1_260)] hover:bg-[oklch(0.97_0.03_260)]">
                                <div className="flex items-center gap-2">
                                    <TrendingUp className="h-4 w-4 text-[oklch(0.5_0.22_260)]" />
                                    <span className="text-sm font-semibold text-slate-700 group-hover:text-[oklch(0.4_0.15_260)]">Practice Salary Negotiation</span>
                                </div>
                                <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-[oklch(0.55_0.22_260)]" />
                            </button>
                        </div>
                    </div>

                    {/* Recommended Mentors Preview */}
                    {recommendedMentors && recommendedMentors.length > 0 && (
                        <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm">
                            <h3 className="text-sm font-bold text-[oklch(0.25_0.05_280)] flex items-center gap-1.5 mb-4">
                                <Users className="w-4 h-4 text-indigo-500" /> Recommended Mentors
                            </h3>
                            <div className="space-y-4">
                                {recommendedMentors.map((mentor: any) => (
                                    <div key={mentor.id} className="space-y-2">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-[10px] font-black shrink-0">
                                                {mentor.full_name[0]}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-slate-900 truncate">{mentor.full_name}</p>
                                                <p className="text-[10px] text-slate-500 truncate">{mentor.specialisation}</p>
                                            </div>
                                        </div>
                                        <Button 
                                            size="sm" 
                                            variant="outline" 
                                            className="w-full h-8 text-xs font-bold rounded-xl border-indigo-100 text-indigo-600 hover:bg-indigo-50"
                                            onClick={() => router.push(`/dashboard/mentorship/${mentor.id}`)}
                                        >
                                            Book Session
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm">
                        <h3 className="mb-4 text-sm font-bold text-[oklch(0.25_0.05_280)]">Recent Activity</h3>
                        {recentActivity.length > 0 ? (
                            <div className="space-y-4">
                                {recentActivity.map((act, i) => (
                                    <div key={i} className="flex gap-3">
                                        <div className={cn("mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border", act.color.replace('bg-', 'border-').replace('50', '200'), act.color)}>
                                            <act.icon className="h-3.5 w-3.5" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold text-[oklch(0.3_0.05_280)]">{act.title}</p>
                                            <p className="text-xs text-[oklch(0.6_0.03_280)]">{new Date(act.date).toLocaleDateString()} at {new Date(act.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-6 text-center text-sm text-[oklch(0.6_0.03_280)]">No recent activity yet.</div>
                        )}
                    </div>

                </div>
            </div>

            {/* ── Bottom Strip: Skill Gaps ─────────────────────────────────────────── */}
            {gapsTickers.length > 0 && (
                <div>
                    <h3 className="mb-3 text-sm font-bold text-[oklch(0.35_0.05_280)]">Skill Radar</h3>
                    <div className="hide-scrollbar flex gap-2 overflow-x-auto pb-4">
                        {gapsTickers.map((g, i) => (
                            <button
                                key={i}
                                onClick={() => router.push('/dashboard/skills')}
                                className={cn(
                                    "shrink-0 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap transition-transform hover:-translate-y-0.5",
                                    g.type === 'critical' ? 'border-red-200 bg-red-50 text-red-700' :
                                        g.type === 'minor' ? 'border-amber-200 bg-amber-50 text-amber-700' :
                                            'border-emerald-200 bg-emerald-50 text-emerald-700'
                                )}
                            >
                                {g.skill}
                            </button>
                        ))}
                    </div>
                </div>
            )}

        </div>
    )
}
