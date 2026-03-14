'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { runGapAnalysis } from '@/app/actions/skills'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Sparkles, Loader2, ChevronRight, AlertTriangle, CheckCircle2, Lightbulb, TrendingUp, RefreshCw } from 'lucide-react'
import {
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    Radar,
    ResponsiveContainer,
    Tooltip,
} from 'recharts'

// ── Types ──────────────────────────────────────────────────────────────────────

interface SkillCoverageItem {
    skill: string
    status: 'present' | 'gap'
    note?: string
}

interface GapReport {
    id: string
    overall_score: number
    skills_coverage: SkillCoverageItem[]
    critical_gaps: string[]
    minor_gaps: string[]
    strong_skills: string[]
    transferable_skills: string[]
    generated_at: string
}

interface Skill {
    id: string
    skill_name: string
    proficiency: 'beginner' | 'intermediate' | 'advanced'
    source: 'pre_break' | 'gap_translated' | 'course_completed'
    last_used?: string
}

// ── Sub-components ─────────────────────────────────────────────────────────────

const PROFICIENCY_COLORS = {
    beginner: 'bg-[oklch(0.97_0.04_200)] text-[oklch(0.45_0.15_210)] border-[oklch(0.85_0.1_210)]',
    intermediate: 'bg-[oklch(0.97_0.04_270)] text-[oklch(0.45_0.18_280)] border-[oklch(0.85_0.1_280)]',
    advanced: 'bg-[oklch(0.97_0.04_300)] text-[oklch(0.45_0.2_300)] border-[oklch(0.85_0.1_300)]',
}

const SOURCE_LABELS = {
    pre_break: 'Pre-break',
    gap_translated: 'AI-identified',
    course_completed: 'Course',
}

const SOURCE_COLORS = {
    pre_break: 'text-[oklch(0.55_0.15_240)]',
    gap_translated: 'text-[oklch(0.55_0.22_300)]',
    course_completed: 'text-[oklch(0.5_0.18_160)]',
}

function SkillCard({ skill }: { skill: Skill }) {
    return (
        <div className="flex items-center justify-between rounded-xl border border-[oklch(0.92_0.02_280)] bg-white px-4 py-3 shadow-sm transition-shadow hover:shadow-md">
            <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-[oklch(0.25_0.05_280)]">{skill.skill_name}</span>
                <span className={cn('text-xs font-medium', SOURCE_COLORS[skill.source])}>
                    {SOURCE_LABELS[skill.source]}
                </span>
            </div>
            <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize', PROFICIENCY_COLORS[skill.proficiency])}>
                {skill.proficiency}
            </span>
        </div>
    )
}

function GapReportCard({ report }: { report: GapReport }) {
    const radarData = (report.skills_coverage ?? []).map((s) => ({
        subject: s.skill.length > 14 ? s.skill.slice(0, 14) + '…' : s.skill,
        score: s.status === 'present' ? 80 + Math.floor(Math.random() * 20) : 25 + Math.floor(Math.random() * 30),
        fullMark: 100,
    }))

    return (
        <div className="space-y-6">
            {/* Score + radar */}
            <div className="grid gap-6 lg:grid-cols-2">
                {/* Score */}
                <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[oklch(0.88_0.08_300)] bg-gradient-to-br from-[oklch(0.97_0.04_300)] to-[oklch(0.97_0.03_260)] p-8">
                    <div className="relative flex h-36 w-36 items-center justify-center">
                        <svg className="absolute inset-0 -rotate-90" viewBox="0 0 144 144">
                            <circle cx="72" cy="72" r="60" fill="none" stroke="oklch(0.9 0.04 280)" strokeWidth="12" />
                            <circle
                                cx="72" cy="72" r="60" fill="none"
                                stroke="url(#scoreGradient)" strokeWidth="12" strokeLinecap="round"
                                strokeDasharray={`${(report.overall_score / 100) * 377} 377`}
                            />
                            <defs>
                                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                                    <stop offset="0%" stopColor="oklch(0.55 0.22 300)" />
                                    <stop offset="100%" stopColor="oklch(0.45 0.25 260)" />
                                </linearGradient>
                            </defs>
                        </svg>
                        <div className="text-center">
                            <p className="text-4xl font-bold text-[oklch(0.25_0.1_280)]">{report.overall_score}</p>
                            <p className="text-xs text-[oklch(0.6_0.05_280)]">/ 100</p>
                        </div>
                    </div>
                    <div className="text-center">
                        <p className="text-lg font-bold text-[oklch(0.3_0.1_280)]">Readiness Score</p>
                        <p className="text-sm text-[oklch(0.55_0.05_280)]">
                            {report.overall_score >= 70 ? 'Strong readiness — apply now' :
                                report.overall_score >= 50 ? 'Good foundation — keep building' :
                                    'Early stage — focus on gaps'}
                        </p>
                    </div>
                </div>

                {/* Radar chart */}
                <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6">
                    <h3 className="mb-2 text-sm font-semibold text-[oklch(0.35_0.05_280)]">Skills Coverage Radar</h3>
                    <ResponsiveContainer width="100%" height={200}>
                        <RadarChart data={radarData}>
                            <PolarGrid stroke="oklch(0.92 0.02 280)" />
                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: 'oklch(0.55 0.03 280)' }} />
                            <Radar dataKey="score" stroke="oklch(0.55 0.22 300)" fill="oklch(0.55 0.22 300)" fillOpacity={0.25} />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: '1px solid oklch(0.9 0.02 280)', fontSize: 12 }}
                            />
                        </RadarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Gaps + strengths */}
            <div className="grid gap-4 sm:grid-cols-2">
                {/* Critical gaps */}
                <div className="rounded-xl border border-red-100 bg-red-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span className="text-sm font-semibold text-red-700">Critical Gaps</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(report.critical_gaps ?? []).map((g) => (
                            <span key={g} className="rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-700">{g}</span>
                        ))}
                    </div>
                </div>

                {/* Minor gaps */}
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 text-amber-500" />
                        <span className="text-sm font-semibold text-amber-700">Worth Developing</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(report.minor_gaps ?? []).map((g) => (
                            <span key={g} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-700">{g}</span>
                        ))}
                    </div>
                </div>

                {/* Strong skills */}
                <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        <span className="text-sm font-semibold text-emerald-700">Your Strengths</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(report.strong_skills ?? []).map((s) => (
                            <span key={s} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">{s}</span>
                        ))}
                    </div>
                </div>

                {/* Transferable */}
                <div className="rounded-xl border border-[oklch(0.88_0.08_300)] bg-[oklch(0.97_0.03_300)] p-4">
                    <div className="mb-3 flex items-center gap-2">
                        <TrendingUp className="h-4 w-4 text-[oklch(0.55_0.22_300)]" />
                        <span className="text-sm font-semibold text-[oklch(0.4_0.12_300)]">Transferable from Break</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {(report.transferable_skills ?? []).map((s) => (
                            <span key={s} className="rounded-full bg-[oklch(0.93_0.05_300)] px-3 py-1 text-xs font-medium text-[oklch(0.45_0.18_300)]">{s}</span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

interface SkillsPageClientProps {
    skills: Skill[]
    latestReport: GapReport | null
}

export function SkillsPageClient({ skills, latestReport: initialReport }: SkillsPageClientProps) {
    const [isPending, startTransition] = useTransition()
    const [report, setReport] = useState<GapReport | null>(initialReport)

    function handleRunAnalysis() {
        startTransition(async () => {
            const result = await runGapAnalysis()
            if (result?.error) {
                toast.error(result.error)
            } else if (result?.data) {
                setReport(result.data as GapReport)
                toast.success('Skill gap analysis complete!')
            }
        })
    }

    const preBreakSkills = skills.filter((s) => s.source === 'pre_break')
    const gapSkills = skills.filter((s) => s.source === 'gap_translated')
    const courseSkills = skills.filter((s) => s.source === 'course_completed')

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">Skill Analysis</h1>
                    <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">
                        {skills.length} skills mapped · AI gap analysis
                    </p>
                </div>
                <Button
                    onClick={handleRunAnalysis}
                    disabled={isPending}
                    className="gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] font-semibold text-white hover:opacity-90"
                >
                    {isPending ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Analysing…</>
                    ) : report ? (
                        <><RefreshCw className="h-4 w-4" /> Re-run Analysis</>
                    ) : (
                        <><Sparkles className="h-4 w-4" /> Run Gap Analysis</>
                    )}
                </Button>
            </div>

            <div className="space-y-8">
                {/* Gap report */}
                {report ? (
                    <section>
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-[oklch(0.3_0.05_280)]">Gap Analysis Report</h2>
                            <span className="text-xs text-[oklch(0.65_0.03_280)]">
                                Generated {new Date(report.generated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </span>
                        </div>
                        <GapReportCard report={report} />
                    </section>
                ) : (
                    <div className="rounded-2xl border border-dashed border-[oklch(0.85_0.06_300)] bg-[oklch(0.98_0.02_300)] p-10 text-center">
                        <Sparkles className="mx-auto mb-3 h-10 w-10 text-[oklch(0.7_0.1_300)]" />
                        <p className="text-base font-semibold text-[oklch(0.35_0.08_280)]">No gap analysis yet</p>
                        <p className="mt-1 text-sm text-[oklch(0.6_0.03_280)]">Click &quot;Run Gap Analysis&quot; to get your personalised readiness report</p>
                    </div>
                )}

                {/* Skills inventory */}
                {skills.length > 0 && (
                    <section>
                        <h2 className="mb-4 text-base font-semibold text-[oklch(0.3_0.05_280)]">
                            Your Skills Inventory
                            <Badge variant="outline" className="ml-2 text-xs">{skills.length} skills</Badge>
                        </h2>

                        {gapSkills.length > 0 && (
                            <div className="mb-5">
                                <div className="mb-2 flex items-center gap-2">
                                    <Sparkles className="h-3.5 w-3.5 text-[oklch(0.55_0.22_300)]" />
                                    <p className="text-xs font-semibold uppercase tracking-widest text-[oklch(0.55_0.22_300)]">
                                        AI-identified from break ({gapSkills.length})
                                    </p>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {gapSkills.map((s) => <SkillCard key={s.id} skill={s} />)}
                                </div>
                            </div>
                        )}

                        {preBreakSkills.length > 0 && (
                            <div className="mb-5">
                                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[oklch(0.55_0.15_240)]">
                                    Pre-break skills ({preBreakSkills.length})
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {preBreakSkills.map((s) => <SkillCard key={s.id} skill={s} />)}
                                </div>
                            </div>
                        )}

                        {courseSkills.length > 0 && (
                            <div>
                                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[oklch(0.5_0.18_160)]">
                                    From courses ({courseSkills.length})
                                </p>
                                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {courseSkills.map((s) => <SkillCard key={s.id} skill={s} />)}
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {skills.length === 0 && !isPending && (
                    <div className="rounded-xl border border-dashed border-[oklch(0.88_0.03_280)] p-10 text-center">
                        <p className="text-sm text-[oklch(0.6_0.03_280)]">No skills recorded yet. Complete onboarding to populate your skills inventory.</p>
                        <Button variant="outline" className="mt-4 gap-1" asChild>
                            <a href="/onboarding">Go to onboarding <ChevronRight className="h-4 w-4" /></a>
                        </Button>
                    </div>
                )}
            </div>
        </div>
    )
}
