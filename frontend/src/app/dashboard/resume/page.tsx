'use client'

import { useState, useCallback, useRef } from 'react'
import { uploadAndAnalyseResume } from '@/app/actions/resume'
import { toast } from 'sonner'
import {
    FileSearch, Upload, CheckCircle2, AlertTriangle, AlertOctagon,
    Copy, Check, ArrowRight, Zap, Shield, Star,
    RotateCcw, Info, Eye, TrendingUp, X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'

// ── Types ──────────────────────────────────────────────────────────────────────

interface RedFlag {
    type: string
    severity: 'critical' | 'moderate' | 'minor'
    original_text: string
    issue: string
    recruiter_read?: string
    rewrite?: string
    rewrites?: { conservative: string; strong: string; aggressive: string }
    ats_impact?: string
}

interface MissingKeyword {
    keyword: string
    why_important: string
    where_to_add: string
    example_usage?: string
}

interface GapReframe {
    original: string
    rewritten?: string
    conservative?: string
    strong?: string
    aggressive?: string
    explanation: string
}

interface GapAnalysis {
    pattern_detected: string
    confidence: number
    evidence: string
    date_anomalies?: string[]
    recruiter_flag: string
    reframes: GapReframe[]
}

interface QuickWin {
    action?: string
    estimated_score_gain?: number
    effort?: 'low' | 'medium' | 'high'
}

interface ScoreBreakdown {
    keyword_score: number
    experience_score: number
    gap_risk_score: number
    formatting_score: number
    seniority_signals_score: number
}

interface Analysis {
    ats_score: number
    ats_score_after_fixes?: number
    gap_pattern?: string
    gap_risk_level: string
    gap_confidence?: number
    score_breakdown?: ScoreBreakdown
    score_breakdown_explanation?: Record<string, string>
    summary: string
    recruiter_perspective?: string
    red_flags: RedFlag[]
    missing_keywords: MissingKeyword[]
    gap_reframe_suggestions?: GapReframe[]
    gap_analysis?: GapAnalysis
    strengths: string[]
    quick_wins: (string | QuickWin)[]
}

interface AnalysisRow {
    id: string
    file_name: string
    ats_score: number
    gap_risk_level: string
    analysis_result: Analysis
    created_at: string
}

// ── Copy Button ────────────────────────────────────────────────────────────────

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
    const [copied, setCopied] = useState(false)
    function copy() {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }
    return (
        <button onClick={copy} className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
            {copied ? <><Check className="h-3 w-3 text-emerald-500" /> Copied!</> : <><Copy className="h-3 w-3" /> {label}</>}
        </button>
    )
}

// ── 3-Tier Rewrite Tabs ────────────────────────────────────────────────────────

function RewriteTabs({ rewrites, fallback }: { rewrites?: { conservative: string; strong: string; aggressive: string }; fallback?: string }) {
    const [active, setActive] = useState<'conservative' | 'strong' | 'aggressive'>('strong')
    const tabs: Array<{ key: 'conservative' | 'strong' | 'aggressive'; label: string; color: string }> = [
        { key: 'conservative', label: 'Conservative', color: 'text-blue-600 border-blue-200 bg-blue-50' },
        { key: 'strong', label: 'Strong', color: 'text-emerald-600 border-emerald-300 bg-emerald-50' },
        { key: 'aggressive', label: 'Aggressive', color: 'text-purple-600 border-purple-200 bg-purple-50' },
    ]

    if (!rewrites) {
        return fallback ? (
            <div className="mt-3 rounded-xl bg-emerald-50 p-3">
                <div className="mb-1 flex items-center justify-between">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Suggested Rewrite</p>
                    <CopyButton text={fallback} />
                </div>
                <p className="text-sm text-emerald-800 font-mono">"{fallback}"</p>
            </div>
        ) : null
    }

    const activeText = rewrites[active]
    return (
        <div className="mt-3">
            <div className="mb-2 flex gap-1">
                {tabs.map(t => (
                    <button key={t.key} onClick={() => setActive(t.key)}
                        className={cn('rounded-lg border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide transition-all', active === t.key ? t.color : 'border-slate-200 bg-white text-slate-400 hover:text-slate-600')}>
                        {t.label}
                    </button>
                ))}
                <div className="ml-auto"><CopyButton text={activeText} /></div>
            </div>
            <div className={cn('rounded-xl p-3 font-mono text-sm', active === 'conservative' ? 'bg-blue-50 text-blue-900' : active === 'strong' ? 'bg-emerald-50 text-emerald-900' : 'bg-purple-50 text-purple-900')}>
                "{activeText}"
            </div>
        </div>
    )
}

// ── Score Bar ──────────────────────────────────────────────────────────────────

function ScoreBar({ label, score, explanation }: { label: string; score: number; explanation?: string }) {
    const color = score >= 70 ? 'bg-emerald-500' : score >= 40 ? 'bg-amber-400' : 'bg-red-400'
    return (
        <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">{label}</span>
                <span className="font-bold text-slate-900">{score}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className={cn('h-full rounded-full transition-all duration-700', color)} style={{ width: `${score}%` }} />
            </div>
            {explanation && <p className="text-[10px] text-slate-400 leading-relaxed">{explanation}</p>}
        </div>
    )
}

// ── Score Gauge ────────────────────────────────────────────────────────────────

function ScoreGauge({ score }: { score: number }) {
    const color = score >= 71 ? '#16a34a' : score >= 41 ? '#d97706' : '#dc2626'
    const circumference = 2 * Math.PI * 52
    const dash = (score / 100) * circumference
    return (
        <div className="relative h-32 w-32">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                <circle cx="60" cy="60" r="52" fill="none" stroke={color} strokeWidth="10"
                    strokeDasharray={`${dash} ${circumference}`} strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 1.2s ease' }} />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-black" style={{ color }}>{score}</span>
                <span className="text-[10px] font-semibold text-slate-400">CURRENT</span>
            </div>
        </div>
    )
}

// ── Gap Pattern Badge ──────────────────────────────────────────────────────────

function GapPatternBadge({ pattern }: { pattern?: string }) {
    const configs: Record<string, { label: string; style: string }> = {
        explicit_gap: { label: 'Explicit Gap Detected', style: 'bg-red-100 text-red-700 border-red-200' },
        hidden_gap: { label: 'Hidden Gap Detected', style: 'bg-orange-100 text-orange-700 border-orange-200' },
        disguised_consulting: { label: 'Disguised Consulting Gap', style: 'bg-amber-100 text-amber-700 border-amber-200' },
        disguised_projects: { label: 'Disguised Projects Gap', style: 'bg-amber-100 text-amber-700 border-amber-200' },
        continuous_career: { label: 'No Gap Detected', style: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
    }
    const cfg = configs[pattern || ''] || { label: pattern || 'Unknown', style: 'bg-slate-100 text-slate-600 border-slate-200' }
    return (
        <span className={cn('inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold', cfg.style)}>{cfg.label}</span>
    )
}

// ── Severity Badge ─────────────────────────────────────────────────────────────

function SeverityBadge({ severity }: { severity: string }) {
    const styles: Record<string, string> = {
        critical: 'bg-red-100 text-red-700 border-red-200',
        moderate: 'bg-amber-100 text-amber-700 border-amber-200',
        minor: 'bg-slate-100 text-slate-600 border-slate-200',
    }
    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', styles[severity] || styles.minor)}>
            {severity}
        </span>
    )
}

// ── Loading Steps ──────────────────────────────────────────────────────────────

const STEPS = [
    'Uploading resume...',
    'Extracting text...',
    'Scanning for ATS patterns...',
    'Identifying gap red flags...',
    'Generating rewrite suggestions...',
]

function LoadingAnalysis({ step, progress }: { step: number; progress: number }) {
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-8 p-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[oklch(0.95_0.05_300)] ring-4 ring-[oklch(0.85_0.1_300)/0.3]">
                <FileSearch className="h-10 w-10 text-[oklch(0.5_0.22_300)] animate-pulse" />
            </div>
            <div className="w-full max-w-md space-y-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] transition-all duration-700"
                        style={{ width: `${progress}%` }} />
                </div>
                <div className="space-y-2">
                    {STEPS.map((s, i) => (
                        <div key={i} className={cn('flex items-center gap-2 text-sm transition-all', i === step ? 'font-bold text-[oklch(0.4_0.15_300)]' : i < step ? 'text-slate-400 line-through' : 'text-slate-300')}>
                            {i < step ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> :
                                i === step ? <div className="h-4 w-4 rounded-full border-2 border-[oklch(0.55_0.22_300)] border-t-transparent animate-spin" /> :
                                    <div className="h-4 w-4 rounded-full border border-slate-200" />}
                            {s}
                        </div>
                    ))}
                </div>
            </div>
            <p className="text-sm text-slate-400">This typically takes 15–30 seconds</p>
        </div>
    )
}

// ── Upload Zone ────────────────────────────────────────────────────────────────

function UploadZone({ onFile }: { onFile: (f: File) => void }) {
    const [dragging, setDragging] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)
    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault(); setDragging(false)
        const file = e.dataTransfer.files[0]; if (file) onFile(file)
    }, [onFile])
    return (
        <div
            className={cn('flex cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-12 transition-all',
                dragging ? 'border-[oklch(0.55_0.22_300)] bg-[oklch(0.97_0.04_300)]' : 'border-slate-200 bg-slate-50 hover:border-[oklch(0.7_0.1_300)] hover:bg-[oklch(0.98_0.02_300)]')}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
        >
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[oklch(0.93_0.05_300)]">
                <Upload className="h-8 w-8 text-[oklch(0.5_0.22_300)]" />
            </div>
            <div className="text-center">
                <p className="font-bold text-slate-700">Drop your resume here, or click to browse</p>
                <p className="mt-1 text-sm text-slate-400">Supports PDF and DOCX · Max 5MB</p>
            </div>
            <input ref={inputRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden" onChange={(e) => { if (e.target.files?.[0]) onFile(e.target.files[0]) }} />
        </div>
    )
}

// ── Keyword Card (modal trigger) ──────────────────────────────────────────────

function KeywordCard({ kw, onClick }: { kw: MissingKeyword; onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition-all hover:border-[oklch(0.7_0.1_300)] hover:bg-[oklch(0.98_0.02_300)] hover:shadow-sm"
        >
            <span className="font-semibold text-slate-700">
                {kw.keyword}
                <span className="ml-1.5 text-[10px] font-normal text-slate-400">→ {kw.where_to_add}</span>
            </span>
            <span className="ml-2 shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-400 hover:border-[oklch(0.7_0.1_300)]">
                View Details
            </span>
        </button>
    )
}

// ── Results View ───────────────────────────────────────────────────────────────

function ResultsView({ data, onReset }: { data: AnalysisRow; onReset: () => void }) {
    const analysis = data.analysis_result
    const riskColors: Record<string, string> = {
        low: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        medium: 'bg-amber-100 text-amber-700 border-amber-200',
        high: 'bg-red-100 text-red-700 border-red-200',
        critical: 'bg-red-200 text-red-800 border-red-300',
    }

    const [checkedWins, setCheckedWins] = useState<Set<number>>(() => {
        try { const s = localStorage.getItem(`qw-${data.id}`); return s ? new Set(JSON.parse(s)) : new Set() } catch { return new Set() }
    })
    const [selectedKeyword, setSelectedKeyword] = useState<MissingKeyword | null>(null)
    function toggleWin(i: number) {
        setCheckedWins(prev => {
            const next = new Set(prev); next.has(i) ? next.delete(i) : next.add(i)
            localStorage.setItem(`qw-${data.id}`, JSON.stringify([...next])); return next
        })
    }

    const sortedQuickWins = [...(analysis.quick_wins || [])].sort((a, b) => {
        const aGain = (typeof a === 'object' ? a.estimated_score_gain : 0) ?? 0
        const bGain = (typeof b === 'object' ? b.estimated_score_gain : 0) ?? 0
        return bGain - aGain
    })
    const totalPotentialGain = sortedQuickWins.reduce((sum, w) => sum + ((typeof w === 'object' ? w.estimated_score_gain : 0) ?? 0), 0)

    const scoreBreakdownLabels: Record<string, string> = {
        keyword_score: 'Keyword Match',
        experience_score: 'Experience Signals',
        gap_risk_score: 'Gap Risk',
        formatting_score: 'Formatting',
        seniority_signals_score: 'Seniority Signals',
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Resume Analysis</h1>
                    <p className="mt-0.5 text-sm text-slate-400">{data.file_name} · {new Date(data.created_at).toLocaleDateString()}</p>
                </div>
                <button onClick={onReset} className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
                    <RotateCcw className="h-4 w-4" /> Upload New Resume
                </button>
            </div>

            {/* ── Section 1: Score Hero ──────────────────────────────────────────── */}
            <div className="rounded-3xl border border-[oklch(0.9_0.04_300)] bg-gradient-to-br from-[oklch(0.97_0.03_300)] to-white p-8 space-y-6">
                {/* Before / After */}
                <div className="flex flex-col items-center gap-4 md:flex-row md:items-center">
                    <ScoreGauge score={analysis.ats_score} />
                    {analysis.ats_score_after_fixes != null && (
                        <>
                            <div className="flex flex-col items-center gap-1">
                                <ArrowRight className="h-6 w-6 text-slate-300" />
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">After Fixes</span>
                            </div>
                            <div className="flex flex-col items-center">
                                <span className="text-5xl font-black text-emerald-600">{analysis.ats_score_after_fixes}</span>
                                <span className="text-xs font-semibold text-emerald-500">+{analysis.ats_score_after_fixes - analysis.ats_score} pts potential</span>
                            </div>
                        </>
                    )}
                    <div className="flex-1 space-y-2 md:ml-6">
                        <div className="flex flex-wrap gap-2">
                            <span className={cn('rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide', riskColors[data.gap_risk_level] || riskColors.medium)}>
                                {data.gap_risk_level} Gap Risk
                            </span>
                            {analysis.gap_confidence != null && analysis.gap_confidence > 30 && (
                                <span className="rounded-full bg-amber-100 border border-amber-200 px-3 py-1 text-xs font-bold text-amber-700">
                                    Gap Confidence: {analysis.gap_confidence}%
                                </span>
                            )}
                            {analysis.gap_pattern && <GapPatternBadge pattern={analysis.gap_pattern} />}
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">{analysis.summary}</p>
                    </div>
                </div>

                {/* Score Breakdown Bars */}
                {analysis.score_breakdown && (
                    <div className="grid gap-4 border-t border-slate-100 pt-5 md:grid-cols-2 lg:grid-cols-3">
                        {Object.entries(analysis.score_breakdown).map(([key, val]) => (
                            <ScoreBar
                                key={key}
                                label={scoreBreakdownLabels[key] || key}
                                score={val as number}
                                explanation={analysis.score_breakdown_explanation?.[key]}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* ── Section 2: Recruiter Perspective ──────────────────────────────── */}
            {analysis.recruiter_perspective && (
                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                            <Eye className="h-4.5 w-4.5 text-amber-600" />
                        </div>
                        <div>
                            <p className="font-bold text-amber-800 mb-1">How a Recruiter Sees This</p>
                            <p className="text-sm text-amber-700 leading-relaxed italic">"{analysis.recruiter_perspective}"</p>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Section 3: Red Flags ───────────────────────────────────────────── */}
            {analysis.red_flags?.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-bold text-slate-900">Issues to Fix</h2>
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-700">{analysis.red_flags.length}</span>
                    </div>
                    <div className="space-y-3">
                        {analysis.red_flags.map((flag, i) => (
                            <div key={i} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                                <div className="mb-3 flex items-center gap-2 flex-wrap">
                                    <SeverityBadge severity={flag.severity} />
                                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{flag.type.replace(/_/g, ' ')}</span>
                                    {flag.ats_impact && (
                                        <span className="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-700">{flag.ats_impact}</span>
                                    )}
                                </div>
                                {/* Current text */}
                                <div className="mb-2 rounded-xl bg-red-50 p-3">
                                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-red-500">Current Text</p>
                                    <p className="text-sm text-red-700 font-mono">"{flag.original_text}"</p>
                                </div>
                                {/* Why it fails */}
                                <p className="text-sm text-slate-700 mb-2">{flag.issue}</p>
                                {/* Recruiter read */}
                                {flag.recruiter_read && (
                                    <p className="text-xs italic text-amber-600 mb-3 border-l-2 border-amber-200 pl-2">Recruiter reads: "{flag.recruiter_read}"</p>
                                )}
                                {/* 3-tier rewrites */}
                                <RewriteTabs rewrites={flag.rewrites} fallback={flag.rewrite} />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Section 4: Gap Analysis ────────────────────────────────────────── */}
            {analysis.gap_analysis && (
                <div className="rounded-3xl border border-[oklch(0.88_0.1_300)] bg-gradient-to-br from-[oklch(0.96_0.05_300)] to-white p-6 space-y-4">
                    <div>
                        <h2 className="text-lg font-bold text-[oklch(0.3_0.1_300)]">Career Gap Analysis</h2>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <GapPatternBadge pattern={analysis.gap_analysis.pattern_detected} />
                            <span className="rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-500">
                                Confidence: {analysis.gap_analysis.confidence}%
                            </span>
                        </div>
                    </div>

                    {analysis.gap_analysis.evidence && (
                        <div className="rounded-xl bg-white/80 border border-[oklch(0.92_0.05_300)] p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Evidence in Resume</p>
                            <p className="text-sm text-slate-700 italic">"{analysis.gap_analysis.evidence}"</p>
                        </div>
                    )}

                    {(analysis.gap_analysis.date_anomalies?.length ?? 0) > 0 && (
                        <div className="rounded-xl bg-red-50 border border-red-100 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-red-500 mb-1">Date Anomalies</p>
                            <ul className="space-y-0.5">
                                {analysis.gap_analysis.date_anomalies?.map((a: string, i: number) => (
                                    <li key={i} className="text-sm text-red-700 flex items-start gap-1.5"><AlertOctagon className="h-3.5 w-3.5 mt-0.5 shrink-0" />{a}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {analysis.gap_analysis.recruiter_flag && (
                        <div className="rounded-xl bg-amber-50 border border-amber-100 p-3">
                            <div className="flex items-start gap-2">
                                <Eye className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                                <p className="text-sm text-amber-800 italic">"{analysis.gap_analysis.recruiter_flag}"</p>
                            </div>
                        </div>
                    )}

                    {/* Gap Reframes */}
                    {analysis.gap_analysis.reframes?.length > 0 && (
                        <div className="space-y-3 pt-2">
                            <p className="text-sm font-bold text-[oklch(0.35_0.1_300)]">Reframe Suggestions</p>
                            {analysis.gap_analysis.reframes.map((r, i) => (
                                <div key={i} className="rounded-xl bg-white/80 border border-[oklch(0.9_0.05_300)] p-4 space-y-2">
                                    <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 font-mono">"{r.original}"</div>
                                    <RewriteTabs rewrites={r.conservative && r.strong && r.aggressive ? { conservative: r.conservative, strong: r.strong, aggressive: r.aggressive } : undefined} fallback={r.rewritten} />
                                    {r.explanation && <p className="text-xs text-slate-500 leading-relaxed pt-1">{r.explanation}</p>}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* ── Section 5: Missing Keywords ────────────────────────────────────── */}
            {analysis.missing_keywords?.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-lg font-bold text-slate-900">Keywords to Add</h2>
                    <div className="grid gap-2 md:grid-cols-2">
                        {analysis.missing_keywords.map((kw, i) => (
                            <KeywordCard key={i} kw={kw} onClick={() => setSelectedKeyword(kw)} />
                        ))}
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1"><Info className="h-3 w-3" /> Click any keyword to see why ATS needs it and get a copy-ready example sentence.</p>
                </div>
            )}

            {/* ── Keyword Detail Modal ───────────────────────────────────────────── */}
            <Dialog open={!!selectedKeyword} onOpenChange={() => setSelectedKeyword(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle className="text-lg font-black text-slate-900">{selectedKeyword?.keyword}</DialogTitle>
                    </DialogHeader>
                    {selectedKeyword && (
                        <div className="space-y-4 pt-1">
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Where to Add</p>
                                <p className="text-sm font-medium text-slate-700">{selectedKeyword.where_to_add}</p>
                            </div>
                            <div className="space-y-1">
                                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Why ATS Needs It</p>
                                <p className="text-sm text-slate-600 leading-relaxed">{selectedKeyword.why_important}</p>
                            </div>
                            {selectedKeyword.example_usage && (
                                <div className="space-y-2">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Example Usage</p>
                                    <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 font-mono text-sm text-slate-700 italic">
                                        "{selectedKeyword.example_usage}"
                                    </div>
                                    <CopyButton text={selectedKeyword.example_usage} label="Copy Example" />
                                </div>
                            )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* ── Section 6: Strengths ───────────────────────────────────────────── */}
            {analysis.strengths?.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <Star className="h-5 w-5 text-emerald-600 fill-emerald-500" />
                        <h2 className="font-bold text-emerald-800">What's Working Well</h2>
                    </div>
                    <ul className="space-y-1.5">
                        {analysis.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-emerald-700">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />{s}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* ── Section 7: Quick Wins ──────────────────────────────────────────── */}
            {sortedQuickWins.length > 0 && (
                <div className="space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <Zap className="h-5 w-5 text-amber-500" />
                        <h2 className="font-bold text-slate-900">Do These First</h2>
                        {totalPotentialGain > 0 && (
                            <span className="rounded-full bg-emerald-100 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-700">
                                Complete all: up to +{totalPotentialGain} pts potential
                            </span>
                        )}
                    </div>
                    <div className="space-y-2">
                        {sortedQuickWins.map((win, i) => {
                            const isObj = typeof win === 'object'
                            const action = isObj ? win.action : win
                            const gain = isObj ? win.estimated_score_gain : null
                            const effort = isObj ? win.effort : null
                            const effortColors: Record<string, string> = { low: 'bg-emerald-100 text-emerald-700', medium: 'bg-amber-100 text-amber-700', high: 'bg-red-100 text-red-700' }
                            return (
                                <button key={i} onClick={() => toggleWin(i)}
                                    className={cn('flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all', checkedWins.has(i) ? 'border-emerald-200 bg-emerald-50 opacity-60' : 'border-slate-100 bg-white hover:border-slate-200')}>
                                    <div className={cn('mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center', checkedWins.has(i) ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300')}>
                                        {checkedWins.has(i) && <Check className="h-3 w-3 text-white" />}
                                    </div>
                                    <span className={cn('flex-1', checkedWins.has(i) ? 'line-through text-slate-400' : 'text-slate-700')}>
                                        <span className="font-bold text-slate-400 mr-1.5">{i + 1}.</span>{action}
                                    </span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        {gain != null && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">+{gain} pts</span>}
                                        {effort && <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-bold capitalize', effortColors[effort] || effortColors.medium)}>{effort}</span>}
                                    </div>
                                </button>
                            )
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function ResumePage() {
    const [analysisResult, setAnalysisResult] = useState<AnalysisRow | null>(null)
    const [analysing, setAnalysing] = useState(false)
    const [step, setStep] = useState(0)
    const [progress, setProgress] = useState(0)

    const STEP_PROGRESS = [10, 30, 55, 75, 92]

    async function handleFile(file: File) {
        setAnalysing(true); setStep(0); setProgress(5)
        for (let i = 0; i < STEPS.length; i++) {
            await new Promise(r => setTimeout(r, i === 0 ? 0 : 800))
            setStep(i); setProgress(STEP_PROGRESS[i])
        }
        const formData = new FormData()
        formData.append('resume', file)
        const result = await uploadAndAnalyseResume(formData)
        setProgress(100)
        await new Promise(r => setTimeout(r, 400))
        if (result.error === 'RATE_LIMIT_EXCEEDED') {
            toast.error("You've used your 2 resume scans for today. Resets at midnight.", {
                description: "Focus on applying with your current optimized resume today!",
                duration: 5000,
            })
            setAnalysing(false); setStep(0); setProgress(0)
            return
        }

        if (result.error) {
            toast.error(result.error)
            setAnalysing(false); setStep(0); setProgress(0)
        } else {
            setAnalysisResult(result.analysis)
            setAnalysing(false)
        }
    }

    if (analysing) return <div className="min-h-screen p-6 md:p-8"><LoadingAnalysis step={step} progress={progress} /></div>
    if (analysisResult) return <div className="min-h-screen p-6 md:p-8"><ResultsView data={analysisResult} onReset={() => setAnalysisResult(null)} /></div>

    return (
        <div className="min-h-screen space-y-10 p-6 md:p-8">
            <div>
                <div className="mb-2 flex items-center gap-2 text-[oklch(0.55_0.22_300)]">
                    <FileSearch className="h-5 w-5" />
                    <span className="text-xs font-bold uppercase tracking-widest">AI Tool</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">Gap-Proof Your Resume</h1>
                <p className="mt-2 text-lg text-slate-500">Our AI scans for ATS red flags, detects disguised gaps, and gives you 3-tier rewrites to pass automated filters</p>
            </div>
            <UploadZone onFile={handleFile} />

            <div className="text-sm text-muted-foreground border rounded-lg p-3 mt-4">
                <p className="font-medium mb-1">
                    🔒 Your privacy is protected
                </p>
                <ul className="space-y-1 text-xs">
                    <li>• Contact information is removed before AI analysis</li>
                    <li>• Your resume file is deleted immediately after analysis completes</li>
                </ul>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
                {[
                    { icon: Shield, title: 'Gap Detection', desc: 'Detects explicit, hidden, and disguised gaps — including fake freelance periods', color: 'bg-red-50 text-red-600' },
                    { icon: TrendingUp, title: 'Before/After Score', desc: 'See your current ATS score and projected score after applying all fixes', color: 'bg-[oklch(0.95_0.04_300)] text-[oklch(0.5_0.22_300)]' },
                    { icon: Zap, title: '3-Tier Rewrites', desc: 'Conservative, Strong, or Aggressive rewrites for every red flag — pick your style', color: 'bg-amber-50 text-amber-600' },
                ].map(({ icon: Icon, title, desc, color }) => (
                    <div key={title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div className={cn('mb-3 flex h-10 w-10 items-center justify-center rounded-xl', color)}><Icon className="h-5 w-5" /></div>
                        <h3 className="font-bold text-slate-800">{title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{desc}</p>
                    </div>
                ))}
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0 text-amber-600" />
                    <div>
                        <h3 className="font-bold text-amber-800">Why this matters</h3>
                        <p className="mt-1 text-sm text-amber-700 leading-relaxed">
                            <strong>75% of resumes are rejected by ATS before a human sees them.</strong> Career gaps — including disguised consulting and freelance periods with no named clients — are the #1 trigger for automatic rejection. We detect every pattern and give you exact rewrites.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
