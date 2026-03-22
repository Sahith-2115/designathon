'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
    MapPin, Clock, Briefcase, Heart, ChevronRight,
    Building2, Star, Shield, Baby, Wifi, CheckCircle2, Loader2
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Employer {
    name: string
    logo_url?: string
    has_returnship_program?: boolean
    dei_score?: number
    flexible_policy?: boolean
    crowdsourced_rating?: number
}

interface Job {
    id: string
    title: string
    description?: string
    industry?: string
    work_mode: string
    experience_level?: string
    location?: string
    salary_range?: string
    returnship_friendly: boolean
    employers: Employer
    matchScore: number
    applicationStatus: { status: string; match_score: number } | null
}

// ── Job Card ──────────────────────────────────────────────────────────────────

const WORK_MODE_COLORS: Record<string, string> = {
    remote: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    hybrid: 'bg-blue-50 text-blue-700 border-blue-200',
    onsite: 'bg-orange-50 text-orange-700 border-orange-200',
}

const STATUS_COLORS: Record<string, string> = {
    saved: 'bg-slate-100 text-slate-600',
    applied: 'bg-blue-100 text-blue-700',
    interviewing: 'bg-amber-100 text-amber-700',
    offered: 'bg-emerald-100 text-emerald-700',
    rejected: 'bg-red-100 text-red-600',
}

function getMatchColor(score: number) {
    if (score >= 85) return 'text-emerald-600 bg-emerald-50 border-emerald-200'
    if (score >= 70) return 'text-blue-600 bg-blue-50 border-blue-200'
    return 'text-amber-600 bg-amber-50 border-amber-200'
}

function JobCard({ job, onSave, onApply }: {
    job: Job
    onSave: (id: string) => Promise<void>
    onApply: (id: string) => Promise<void>
}) {
    const [expanded, setExpanded] = useState(false)
    const [busy, setBusy] = useState(false)

    async function handleSave() {
        setBusy(true)
        await onSave(job.id)
        setBusy(false)
    }

    async function handleApply() {
        setBusy(true)
        await onApply(job.id)
        setBusy(false)
    }

    return (
        <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm transition-all duration-200 hover:shadow-md">
            {/* Header */}
            <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                    {job.employers.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={job.employers.logo_url}
                            alt={job.employers.name}
                            className="h-10 w-10 rounded-lg object-contain border border-[oklch(0.92_0.02_280)] bg-white p-1"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                        />
                    ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[oklch(0.95_0.03_280)]">
                            <Building2 className="h-5 w-5 text-[oklch(0.6_0.05_280)]" />
                        </div>
                    )}
                    <div>
                        <h3 className="text-sm font-bold leading-snug text-[oklch(0.2_0.05_280)]">{job.title}</h3>
                        <p className="text-xs text-[oklch(0.55_0.03_280)]">{job.employers.name}</p>
                    </div>
                </div>
                {/* Match score */}
                <span className={cn('shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-bold', getMatchColor(job.matchScore))}>
                    {job.matchScore}% match
                </span>
            </div>

            {/* Chips */}
            <div className="mb-3 flex flex-wrap gap-1.5">
                <span className={cn('flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize', WORK_MODE_COLORS[job.work_mode] ?? '')}>
                    <Wifi className="h-3 w-3" /> {job.work_mode}
                </span>
                {job.location && (
                    <span className="flex items-center gap-1 rounded-full border border-[oklch(0.9_0.02_280)] px-2.5 py-0.5 text-xs text-[oklch(0.55_0.03_280)]">
                        <MapPin className="h-3 w-3" /> {job.location}
                    </span>
                )}
                {job.salary_range && (
                    <span className="rounded-full border border-[oklch(0.9_0.02_280)] px-2.5 py-0.5 text-xs text-[oklch(0.55_0.03_280)]">
                        {job.salary_range}
                    </span>
                )}
                {job.returnship_friendly && (
                    <span className="flex items-center gap-1 rounded-full border border-[oklch(0.88_0.08_300)] bg-[oklch(0.97_0.03_300)] px-2.5 py-0.5 text-xs font-medium text-[oklch(0.45_0.18_300)]">
                        <CheckCircle2 className="h-3 w-3" /> Returnship
                    </span>
                )}
            </div>

            {/* Employer badges */}
            <div className="mb-3 flex flex-wrap gap-1.5">
                {job.employers.has_returnship_program && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.97_0.02_280)] px-2 py-0.5 text-[10px] text-[oklch(0.55_0.05_280)]">
                        <Heart className="h-3 w-3 text-pink-400" /> Returnship programme
                    </span>
                )}
                {job.employers.flexible_policy && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.97_0.02_280)] px-2 py-0.5 text-[10px] text-[oklch(0.55_0.05_280)]">
                        <Clock className="h-3 w-3 text-blue-400" /> Flexible hours
                    </span>
                )}
                {job.employers.dei_score && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.97_0.02_280)] px-2 py-0.5 text-[10px] text-[oklch(0.55_0.05_280)]">
                        <Shield className="h-3 w-3 text-emerald-400" /> DEI {job.employers.dei_score}/100
                    </span>
                )}
                {job.employers.crowdsourced_rating && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.97_0.02_280)] px-2 py-0.5 text-[10px] text-[oklch(0.55_0.05_280)]">
                        <Star className="h-3 w-3 text-amber-400" /> {job.employers.crowdsourced_rating}
                    </span>
                )}
            </div>

            {/* Description expand */}
            {job.description && (
                <div className="mb-3">
                    <p className={cn('text-xs leading-relaxed text-[oklch(0.5_0.03_280)]', !expanded && 'line-clamp-2')}>
                        {job.description}
                    </p>
                    <button
                        onClick={() => setExpanded(!expanded)}
                        className="mt-1 flex items-center gap-0.5 text-[10px] font-medium text-[oklch(0.5_0.15_300)] hover:underline"
                    >
                        {expanded ? 'Show less' : 'Read more'} <ChevronRight className={cn('h-3 w-3 transition-transform', expanded && 'rotate-90')} />
                    </button>
                </div>
            )}

            {/* Actions */}
            <div className="flex gap-2">
                {job.applicationStatus ? (
                    <span className={cn('rounded-full px-3 py-1.5 text-xs font-semibold capitalize', STATUS_COLORS[job.applicationStatus.status])}>
                        {job.applicationStatus.status}
                    </span>
                ) : (
                    <>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 gap-1 text-xs"
                            disabled={busy}
                            onClick={handleSave}
                        >
                            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Heart className="h-3 w-3" />}
                            Save
                        </Button>
                        <Button
                            size="sm"
                            className="h-8 gap-1 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-xs font-semibold text-white hover:opacity-90"
                            disabled={busy}
                            onClick={handleApply}
                        >
                            {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                            Apply
                        </Button>
                    </>
                )}
            </div>
        </div>
    )
}

// ── Main Client ───────────────────────────────────────────────────────────────

interface JobsClientProps {
    jobs: Job[]
    userProfile: { industry?: string; work_preference?: string; target_role?: string } | null
}

export function JobsClient({ jobs: initialJobs, userProfile }: JobsClientProps) {
    const [jobs, setJobs] = useState<Job[]>(initialJobs)
    const [filter, setFilter] = useState<'all' | 'returnship' | 'remote' | 'hybrid' | 'onsite'>('all')
    const [industryFilter, setIndustryFilter] = useState<string>('all')
    const [, startTransition] = useTransition()

    const industries = ['all', ...Array.from(new Set(jobs.map((j) => j.industry).filter(Boolean))) as string[]]

    const filtered = jobs
        .filter((j) => {
            if (filter === 'returnship') return j.returnship_friendly
            if (filter !== 'all') return j.work_mode === filter
            return true
        })
        .filter((j) => industryFilter === 'all' || j.industry === industryFilter)
        .sort((a, b) => b.matchScore - a.matchScore)

    async function handleSave(jobId: string) {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { toast.error('Please sign in'); return }
        const { error } = await supabase.from('job_applications').insert({
            user_id: user.id, job_id: jobId, status: 'saved', match_score: jobs.find(j => j.id === jobId)?.matchScore ?? 70,
        })
        if (error) { toast.error('Could not save job'); return }
        setJobs((prev) => prev.map((j) => j.id === jobId ? { ...j, applicationStatus: { status: 'saved', match_score: j.matchScore } } : j))
        toast.success('Job saved to your list!')
        startTransition(() => { })
    }

    async function handleApply(jobId: string) {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) { toast.error('Please sign in'); return }
        const existing = jobs.find(j => j.id === jobId)?.applicationStatus
        if (existing) {
            await supabase.from('job_applications').update({ status: 'applied', applied_at: new Date().toISOString() }).eq('job_id', jobId).eq('user_id', user.id)
        } else {
            await supabase.from('job_applications').insert({
                user_id: user.id, job_id: jobId, status: 'applied',
                match_score: jobs.find(j => j.id === jobId)?.matchScore ?? 70,
                applied_at: new Date().toISOString(),
            })
        }
        setJobs((prev) => prev.map((j) => j.id === jobId ? { ...j, applicationStatus: { status: 'applied', match_score: j.matchScore } } : j))
        toast.success('Marked as applied! Best of luck 🍀')
        startTransition(() => { })
    }

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">Job Matches</h1>
                <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">
                    {filtered.length} roles matched · sorted by relevance to your profile
                </p>
            </div>

            {/* Filters */}
            <div className="mb-6 space-y-3">
                <div className="flex flex-wrap gap-2">
                    {(['all', 'returnship', 'remote', 'hybrid', 'onsite'] as const).map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={cn(
                                'rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition-all',
                                filter === f
                                    ? 'border-[oklch(0.55_0.22_300)] bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-white shadow-sm'
                                    : 'border-[oklch(0.88_0.03_280)] text-[oklch(0.5_0.05_280)] hover:border-[oklch(0.7_0.1_300)]'
                            )}
                        >
                            {f === 'all' ? 'All roles' : f === 'returnship' ? '✦ Returnship' : f}
                        </button>
                    ))}
                </div>
                <div className="flex flex-wrap gap-2">
                    {industries.map((ind) => (
                        <button
                            key={ind}
                            onClick={() => setIndustryFilter(ind)}
                            className={cn(
                                'rounded-full border px-3 py-1 text-xs font-medium capitalize transition-all',
                                industryFilter === ind
                                    ? 'border-[oklch(0.55_0.15_240)] bg-[oklch(0.95_0.05_240)] text-[oklch(0.4_0.15_240)]'
                                    : 'border-[oklch(0.9_0.02_280)] text-[oklch(0.55_0.03_280)] hover:bg-[oklch(0.97_0.02_280)]'
                            )}
                        >
                            {ind === 'all' ? 'All industries' : ind}
                        </button>
                    ))}
                </div>
            </div>

            {/* Job grid */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((job) => (
                    <JobCard key={job.id} job={job} onSave={handleSave} onApply={handleApply} />
                ))}
            </div>

            {filtered.length === 0 && (
                <div className="rounded-xl border border-dashed border-[oklch(0.88_0.03_280)] py-16 text-center">
                    <Briefcase className="mx-auto mb-2 h-10 w-10 text-[oklch(0.75_0.03_280)]" />
                    <p className="text-sm text-[oklch(0.6_0.03_280)]">No jobs match the current filter</p>
                </div>
            )}
        </div>
    )
}
