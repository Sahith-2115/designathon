'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { generateRoadmap, updateRoadmapItemStatus } from '@/app/actions/roadmap'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import {
    Sparkles, Loader2, RefreshCw, ExternalLink,
    BookOpen, Users, Award, Send, CheckCircle2, Circle, Clock
} from 'lucide-react'

interface RoadmapItem {
    id: string
    week_number: number
    skill_focus: string
    course_title: string
    course_url: string
    estimated_hours: number
    action_type: 'course' | 'networking' | 'confidence' | 'application'
    status: 'pending' | 'in_progress' | 'completed'
}

const ACTION_TYPE_META = {
    course: { icon: BookOpen, label: 'Course', color: 'text-[oklch(0.5_0.2_260)] bg-[oklch(0.97_0.04_260)] border-[oklch(0.88_0.08_260)]' },
    networking: { icon: Users, label: 'Networking', color: 'text-[oklch(0.5_0.2_200)] bg-[oklch(0.97_0.04_200)] border-[oklch(0.88_0.08_200)]' },
    confidence: { icon: Award, label: 'Confidence', color: 'text-[oklch(0.5_0.2_300)] bg-[oklch(0.97_0.04_300)] border-[oklch(0.88_0.08_300)]' },
    application: { icon: Send, label: 'Application', color: 'text-[oklch(0.5_0.2_150)] bg-[oklch(0.97_0.04_150)] border-[oklch(0.88_0.08_150)]' },
}

function RoadmapCard({ item, onStatusChange }: { item: RoadmapItem; onStatusChange: (id: string, s: RoadmapItem['status']) => void }) {
    const meta = ACTION_TYPE_META[item.action_type]
    const Icon = meta.icon

    return (
        <div className={cn(
            'relative rounded-xl border bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md',
            item.status === 'completed' ? 'border-emerald-100 opacity-75' : 'border-[oklch(0.92_0.02_280)]'
        )}>
            {/* Week badge */}
            <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full bg-[oklch(0.95_0.03_280)] px-2.5 py-0.5 text-xs font-bold text-[oklch(0.45_0.1_280)]">
                    Week {item.week_number}
                </span>
                <span className={cn('flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium', meta.color)}>
                    <Icon className="h-3 w-3" /> {meta.label}
                </span>
            </div>

            {/* Content */}
            <p className="mb-0.5 text-xs font-semibold uppercase tracking-wide text-[oklch(0.6_0.08_300)]">
                {item.skill_focus}
            </p>
            <h3 className={cn('mb-3 text-sm font-bold leading-snug text-[oklch(0.25_0.05_280)]', item.status === 'completed' && 'line-through opacity-60')}>
                {item.course_title}
            </h3>

            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1 text-xs text-[oklch(0.6_0.03_280)]">
                        <Clock className="h-3 w-3" /> {item.estimated_hours}h
                    </span>
                    {item.course_url && (
                        <a
                            href={item.course_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-xs font-medium text-[oklch(0.5_0.18_280)] hover:underline"
                        >
                            Open <ExternalLink className="h-3 w-3" />
                        </a>
                    )}
                </div>

                {/* Status cycle button */}
                <button
                    onClick={() => {
                        const next = item.status === 'pending' ? 'in_progress' :
                            item.status === 'in_progress' ? 'completed' : 'pending'
                        onStatusChange(item.id, next)
                    }}
                    className="flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors hover:bg-[oklch(0.96_0.02_280)]"
                >
                    {item.status === 'completed' ? (
                        <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> Done</>
                    ) : item.status === 'in_progress' ? (
                        <><Clock className="h-3.5 w-3.5 text-amber-500" /> In progress</>
                    ) : (
                        <><Circle className="h-3.5 w-3.5 text-[oklch(0.7_0.03_280)]" /> Start</>
                    )}
                </button>
            </div>
        </div>
    )
}

interface RoadmapClientProps {
    initialItems: RoadmapItem[]
    hasGapReport: boolean
}

export function RoadmapClient({ initialItems, hasGapReport }: RoadmapClientProps) {
    const [items, setItems] = useState<RoadmapItem[]>(initialItems)
    const [isPending, startTransition] = useTransition()

    const completed = items.filter((i) => i.status === 'completed').length
    const completionPct = items.length > 0 ? Math.round((completed / items.length) * 100) : 0

    function handleStatusChange(id: string, status: RoadmapItem['status']) {
        setItems((prev) => prev.map((i) => i.id === id ? { ...i, status } : i))
        startTransition(async () => {
            const res = await updateRoadmapItemStatus(id, status)
            if (res?.error) toast.error(res.error)
        })
    }

    function handleGenerate() {
        startTransition(async () => {
            const res = await generateRoadmap()
            if (res?.error) {
                toast.error(res.error)
            } else {
                toast.success(`12-week roadmap generated!`)
                window.location.reload()
            }
        })
    }

    // Group by week for display
    const weeks = Array.from(new Set(items.map((i) => i.week_number))).sort((a, b) => a - b)

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">My Roadmap</h1>
                    <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">
                        Your AI-generated 12-week return-to-work plan
                    </p>
                </div>
                <Button
                    onClick={handleGenerate}
                    disabled={isPending}
                    className="gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] font-semibold text-white hover:opacity-90"
                >
                    {isPending ? (
                        <><Loader2 className="h-4 w-4 animate-spin" /> Generating…</>
                    ) : items.length > 0 ? (
                        <><RefreshCw className="h-4 w-4" /> Regenerate</>
                    ) : (
                        <><Sparkles className="h-4 w-4" /> Generate My Roadmap</>
                    )}
                </Button>
            </div>

            {items.length > 0 && (
                <div className="mb-8 rounded-xl border border-[oklch(0.88_0.05_280)] bg-white p-5 shadow-sm">
                    <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-semibold text-[oklch(0.35_0.05_280)]">Overall Progress</span>
                        <span className="font-bold text-[oklch(0.45_0.18_300)]">{completionPct}% complete</span>
                    </div>
                    <Progress value={completionPct} className="h-2.5" />
                    <div className="mt-2 flex gap-4 text-xs text-[oklch(0.6_0.03_280)]">
                        <span>{completed} completed</span>
                        <span>{items.filter((i) => i.status === 'in_progress').length} in progress</span>
                        <span>{items.filter((i) => i.status === 'pending').length} pending</span>
                    </div>
                </div>
            )}

            {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-[oklch(0.85_0.06_300)] bg-[oklch(0.98_0.02_300)] py-20 text-center">
                    <Sparkles className="h-12 w-12 text-[oklch(0.7_0.1_300)]" />
                    <div>
                        <p className="text-base font-semibold text-[oklch(0.35_0.08_280)]">No roadmap yet</p>
                        <p className="mt-1 max-w-xs text-sm text-[oklch(0.6_0.03_280)]">
                            {hasGapReport
                                ? 'Click "Generate My Roadmap" to get a personalised 12-week plan'
                                : 'Run a skill gap analysis first, then generate your roadmap'}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    {weeks.map((week) => {
                        const weekItems = items.filter((i) => i.week_number === week)
                        return (
                            <section key={week}>
                                <div className="mb-3 flex items-center gap-3">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-xs font-bold text-white shadow-sm">
                                        {week}
                                    </div>
                                    <span className="text-sm font-semibold text-[oklch(0.3_0.05_280)]">Week {week}</span>
                                    <div className="h-px flex-1 bg-[oklch(0.92_0.02_280)]" />
                                </div>
                                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                    {weekItems.map((item) => (
                                        <RoadmapCard key={item.id} item={item} onStatusChange={handleStatusChange} />
                                    ))}
                                </div>
                            </section>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
