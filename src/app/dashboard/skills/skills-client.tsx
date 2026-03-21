'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
    RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer
} from 'recharts'
import {
    Sparkles, Loader2, ArrowRight, BrainCircuit, Target, Star,
    AlertTriangle, Lightbulb, CheckCircle2, TrendingUp, Pickaxe
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface SkillGapReport {
    id: string
    overall_score: number
    skills_coverage: {
        core_skills: number
        technical: number
        leadership: number
    }
    critical_gaps: { skill: string; priority: string; reason: string }[]
    minor_gaps: { skill: string; priority: string; reason: string }[]
    strong_skills: { skill: string; proficiency: string; note: string }[]
    transferable_skills: { skill: string; from_context: string; applicable_as: string }[]
    summary: string
    generated_at: string
}

interface SkillsPageClientProps {
    initialReport: SkillGapReport | null
}

// ── Sub-components ─────────────────────────────────────────────────────────────

function ProgressBar({ label, value }: { label: string; value: number }) {
    return (
        <div className="mb-3 last:mb-0">
            <div className="mb-1.5 flex justify-between text-xs font-semibold">
                <span className="text-[oklch(0.35_0.05_280)]">{label}</span>
                <span className="text-[oklch(0.45_0.15_280)]">{value}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[oklch(0.95_0.02_280)]">
                <div
                    className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] transition-all duration-1000 ease-out"
                    style={{ width: `${value}%` }}
                />
            </div>
        </div>
    )
}

function StatBadge({ label, count, color }: { label: string; count: number; color: string }) {
    return (
        <div className={cn("flex flex-col rounded-xl border p-3 text-center", color)}>
            <span className="text-2xl font-bold">{count}</span>
            <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-80">{label}</span>
        </div>
    )
}

function AddToPlanBtn({ skillName, onAdd }: { skillName: string; onAdd: (skill: string) => Promise<void> }) {
    const [busy, setBusy] = useState(false)
    const [added, setAdded] = useState(false)

    async function handleAdd() {
        setBusy(true)
        await onAdd(skillName)
        setAdded(true)
        setBusy(false)
    }

    if (added) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                <CheckCircle2 className="h-3 w-3" /> Added
            </span>
        )
    }

    return (
        <button
            onClick={handleAdd}
            disabled={busy}
            className="flex h-7 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-200 focus:ring-offset-1"
        >
            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Pickaxe className="h-3 w-3" />}
            Add to Plan
        </button>
    )
}

// ── Main Component ─────────────────────────────────────────────────────────────

export function SkillsClient({ initialReport }: SkillsPageClientProps) {
    const [report, setReport] = useState<SkillGapReport | null>(initialReport)
    const router = useRouter()

    // Auto-refresh logic if no report yet
    useEffect(() => {
        if (report) return
        const interval = setInterval(async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return
            const { data } = await supabase
                .from('skill_gap_reports')
                .select('*')
                .eq('user_id', user.id)
                .order('generated_at', { ascending: false })
                .limit(1)
                .single()

            if (data) {
                setReport(data as SkillGapReport)
                toast.success('Your skill analysis is ready!')
                router.refresh()
            }
        }, 5000)
        return () => clearInterval(interval)
    }, [report, router])

    async function handleAddToLearningPlan(skillName: string) {
        try {
            const { addSkillToRoadmap } = await import('@/app/actions/roadmap')
            const result = await addSkillToRoadmap(skillName)
            
            if (result.success) {
                toast.success(result.message || `${skillName} added to your Roadmap!`)
                router.refresh()
            }
        } catch (error: any) {
            toast.error('Failed to add: ' + error.message)
        }
    }

    if (!report) {
        return (
            <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
                <div className="relative mb-6 h-24 w-24">
                    <div className="absolute inset-0 animate-ping rounded-full bg-[oklch(0.9_0.05_280)] opacity-75"></div>
                    <div className="relative flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-white shadow-xl">
                        <BrainCircuit className="h-10 w-10 animate-pulse" />
                    </div>
                </div>
                <h2 className="text-xl font-bold text-[oklch(0.25_0.05_280)]">Your skill analysis is being prepared...</h2>
                <p className="mx-auto mt-3 max-w-sm text-sm text-[oklch(0.55_0.03_280)]">
                    Our AI is evaluating your experience against live market data for your target role. This usually takes 10-15 seconds.
                </p>
            </div>
        )
    }

    const scoreColor = report.overall_score >= 70 ? 'oklch(0.6 0.2 150)' :
        report.overall_score >= 40 ? 'oklch(0.65 0.2 60)' : 'oklch(0.6 0.2 20)'

    const scoreBadgeBg = report.overall_score >= 70 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
        report.overall_score >= 40 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-red-50 text-red-700 border-red-200'

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">Skill Gap Analysis</h1>
                <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">AI-powered evaluation against your target role</p>
            </div>

            {/* ── Section 1: Hero Scores ────────────────────────────────────────────── */}
            <div className="mb-10 grid gap-6 md:grid-cols-3">
                {/* Overall Score Radial */}
                <div className="flex flex-col items-center justify-center rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6 shadow-sm">
                    <h3 className="mb-2 text-center text-sm font-semibold text-[oklch(0.35_0.05_280)]">Overall Readiness</h3>
                    <div className="relative flex h-40 w-40 items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadialBarChart
                                cx="50%" cy="50%" innerRadius="70%" outerRadius="100%"
                                barSize={12} data={[{ name: 'L1', value: report.overall_score, fill: scoreColor }]}
                                startAngle={210} endAngle={-30}
                            >
                                <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
                                <RadialBar background={{ fill: 'oklch(0.95 0.02 280)' }} dataKey="value" cornerRadius={6} />
                            </RadialBarChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-4xl font-black text-[oklch(0.25_0.05_280)]">{report.overall_score}</span>
                        </div>
                    </div>
                    <div className={cn('mt-2 rounded-full border px-3 py-0.5 text-xs font-bold uppercase tracking-wider', scoreBadgeBg)}>
                        {report.overall_score >= 70 ? 'Strong Match' : report.overall_score >= 40 ? 'Moderate Match' : 'Gap Heavy'}
                    </div>
                </div>

                {/* Breakdown Bars */}
                <div className="flex flex-col justify-center rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6 shadow-sm">
                    <h3 className="mb-5 text-sm font-semibold text-[oklch(0.35_0.05_280)]">Skills Coverage Breakdown</h3>
                    <ProgressBar label="Core Functional" value={report.skills_coverage.core_skills} />
                    <ProgressBar label="Technical / Hard" value={report.skills_coverage.technical} />
                    <ProgressBar label="Leadership / Soft" value={report.skills_coverage.leadership} />
                </div>

                {/* Count Badges */}
                <div className="grid grid-cols-2 gap-3">
                    <StatBadge label="Critical Gaps" count={report.critical_gaps.length} color="bg-red-50 text-red-700 border-red-100" />
                    <StatBadge label="Minor Gaps" count={report.minor_gaps.length} color="bg-amber-50 text-amber-700 border-amber-100" />
                    <StatBadge label="Strong Skills" count={report.strong_skills.length} color="bg-emerald-50 text-emerald-700 border-emerald-100" />
                    <StatBadge label="Transferable" count={report.transferable_skills.length} color="bg-[oklch(0.97_0.04_300)] text-[oklch(0.45_0.18_300)] border-[oklch(0.93_0.05_300)]" />
                </div>
            </div>

            {/* ── Section 6: AI Summary Pull Quote ───────────────────────────────────── */}
            <div className="mb-12 relative rounded-2xl bg-gradient-to-br from-[oklch(0.98_0.01_280)] to-white p-8 text-center shadow-[inset_0_2px_10px_rgba(0,0,0,0.02)] border border-[oklch(0.92_0.02_280)]">
                <Sparkles className="absolute -left-2 -top-2 h-6 w-6 text-[oklch(0.7_0.1_300)] opacity-50" />
                <p className="mx-auto max-w-3xl text-lg font-medium italic leading-relaxed text-[oklch(0.35_0.05_280)]">
                    "{report.summary}"
                </p>
            </div>

            {/* ── Transferable Skills (Highlight) ──────────────────────────────────── */}
            {report.transferable_skills.length > 0 && (
                <div className="mb-12 rounded-3xl border border-[oklch(0.85_0.08_300)] bg-[oklch(0.97_0.03_300)] p-8 shadow-sm">
                    <div className="mb-6 flex items-center justify-between">
                        <div>
                            <h2 className="flex items-center gap-2 text-xl font-bold text-[oklch(0.25_0.1_300)]">
                                <BrainCircuit className="h-6 w-6" /> Skills from your career break — reframed
                            </h2>
                            <p className="mt-1 text-sm text-[oklch(0.4_0.12_300)]">Life experience translated into professional capital.</p>
                        </div>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                        {report.transferable_skills.map((s, i) => (
                            <div key={i} className="rounded-xl border border-[oklch(0.9_0.05_300)] bg-white/60 p-5 backdrop-blur-sm overflow-hidden">
                                <div className="mb-2 max-w-full rounded-full bg-[oklch(0.93_0.05_300)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[oklch(0.45_0.18_300)]">
                                    <span className="block truncate max-w-full" title={s.from_context}>
                                        {s.from_context}
                                    </span>
                                </div>
                                <h3 className="mb-2 font-bold text-[oklch(0.25_0.1_300)]">{s.skill}</h3>
                                <p className="text-xs leading-relaxed text-[oklch(0.4_0.12_300)]">
                                    <span className="font-semibold">Professional translation:</span> {s.applicable_as}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Detailed Lists (Strong, Critical, Minor) ─────────────────────────── */}
            <div className="grid gap-8 lg:grid-cols-3">
                {/* Strong Skills */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-2">
                        <Star className="h-5 w-5 text-emerald-500 fill-emerald-500" />
                        <h2 className="text-lg font-bold text-[oklch(0.25_0.05_280)]">Strong Skills</h2>
                    </div>
                    <div className="space-y-3">
                        {report.strong_skills.map((s, i) => (
                            <div key={i} className="overflow-hidden rounded-xl border border-emerald-100 bg-emerald-50/50 shadow-sm relative">
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-400"></div>
                                <div className="p-4 pl-5">
                                    <div className="mb-2 flex items-start justify-between">
                                        <h3 className="font-bold text-emerald-950">{s.skill}</h3>
                                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                                            {s.proficiency}
                                        </span>
                                    </div>
                                    <p className="text-xs leading-relaxed text-emerald-800/80">{s.note}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Critical Gaps */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-2">
                        <AlertTriangle className="h-5 w-5 text-red-500" />
                        <h2 className="text-lg font-bold text-[oklch(0.25_0.05_280)]">Critical Gaps</h2>
                    </div>
                    <div className="space-y-3">
                        {report.critical_gaps.map((s, i) => (
                            <div key={i} className="overflow-hidden rounded-xl border border-red-100 bg-white shadow-sm relative transition-all hover:border-red-200">
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-red-400"></div>
                                <div className="p-4 pl-5">
                                    <div className="mb-2 flex items-start justify-between">
                                        <h3 className="font-bold text-slate-900">{s.skill}</h3>
                                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-800">
                                            {s.priority}
                                        </span>
                                    </div>
                                    <p className="mb-4 text-xs leading-relaxed text-slate-600">{s.reason}</p>
                                    <div className="flex justify-end border-t border-slate-100 pt-3">
                                        <AddToPlanBtn skillName={s.skill} onAdd={handleAddToLearningPlan} />
                                    </div>
                                </div>
                            </div>
                        ))}
                        {report.critical_gaps.length === 0 && (
                            <p className="text-sm text-slate-500 p-4text-center bg-slate-50 rounded-xl">No critical gaps identified.</p>
                        )}
                    </div>
                </section>

                {/* Minor Gaps */}
                <section className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-2">
                        <Lightbulb className="h-5 w-5 text-amber-500" />
                        <h2 className="text-lg font-bold text-[oklch(0.25_0.05_280)]">Worth Developing</h2>
                    </div>
                    <div className="space-y-3">
                        {report.minor_gaps.map((s, i) => (
                            <div key={i} className="overflow-hidden rounded-xl border border-amber-100 bg-white shadow-sm relative transition-all hover:border-amber-200">
                                <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-400"></div>
                                <div className="p-4 pl-5">
                                    <div className="mb-2 flex items-start justify-between">
                                        <h3 className="font-bold text-slate-900">{s.skill}</h3>
                                    </div>
                                    <p className="mb-4 text-xs leading-relaxed text-slate-600">{s.reason}</p>
                                    <div className="flex justify-end border-t border-slate-100 pt-3">
                                        <AddToPlanBtn skillName={s.skill} onAdd={handleAddToLearningPlan} />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

        </div>
    )
}
