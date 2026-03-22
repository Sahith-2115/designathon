'use client'

import { useState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { uploadAndAnalyseResume } from '@/app/actions/resume'
import { toast } from 'sonner'
import {
    FileSearch, Upload, CheckCircle2, AlertTriangle, AlertOctagon,
    Copy, Check, ArrowRight, FileText, Zap, Shield, Star, ChevronRight,
    RotateCcw, Info, XCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ── Types ──────────────────────────────────────────────────────────────────────

interface RedFlag {
    type: string
    severity: 'critical' | 'moderate' | 'minor'
    original_text: string
    issue: string
    rewrite: string
}

interface MissingKeyword {
    keyword: string
    why_important: string
    where_to_add: string
}

interface GapReframe {
    original: string
    rewritten: string
    explanation: string
}

interface Analysis {
    ats_score: number
    gap_risk_level: 'low' | 'medium' | 'high'
    summary: string
    red_flags: RedFlag[]
    missing_keywords: MissingKeyword[]
    gap_reframe_suggestions: GapReframe[]
    strengths: string[]
    quick_wins: string[]
}

interface AnalysisRow {
    id: string
    file_name: string
    ats_score: number
    gap_risk_level: string
    analysis_result: Analysis
    created_at: string
}

// ── Score Gauge ────────────────────────────────────────────────────────────────

function ScoreGauge({ score }: { score: number }) {
    const color = score >= 71 ? '#16a34a' : score >= 41 ? '#d97706' : '#dc2626'
    const label = score >= 71 ? 'Good' : score >= 41 ? 'Needs Work' : 'At Risk'
    const circumference = 2 * Math.PI * 52
    const dash = (score / 100) * circumference

    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative h-36 w-36">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="10" />
                    <circle
                        cx="60" cy="60" r="52" fill="none"
                        stroke={color} strokeWidth="10"
                        strokeDasharray={`${dash} ${circumference}`}
                        strokeLinecap="round"
                        style={{ transition: 'stroke-dasharray 1.2s ease' }}
                    />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-black" style={{ color }}>{score}</span>
                    <span className="text-xs font-semibold text-slate-500">{label}</span>
                </div>
            </div>
            <p className="text-sm font-semibold text-slate-600">ATS Compatibility Score</p>
        </div>
    )
}

// ── Copy Button ────────────────────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false)
    function copy() {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }
    return (
        <button
            onClick={copy}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
        >
            {copied ? <><Check className="h-3 w-3 text-emerald-500" /> Copied!</> : <><Copy className="h-3 w-3" /> Copy</>}
        </button>
    )
}

// ── Severity Badge ─────────────────────────────────────────────────────────────

function SeverityBadge({ severity }: { severity: string }) {
    const styles = {
        critical: 'bg-red-100 text-red-700 border-red-200',
        moderate: 'bg-amber-100 text-amber-700 border-amber-200',
        minor: 'bg-slate-100 text-slate-600 border-slate-200',
    }
    const icons = {
        critical: AlertOctagon,
        moderate: AlertTriangle,
        minor: Info,
    }
    const Icon = icons[severity as keyof typeof icons] || Info
    return (
        <span className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest', styles[severity as keyof typeof styles] || styles.minor)}>
            <Icon className="h-3 w-3" />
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
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] transition-all duration-700"
                        style={{ width: `${progress}%` }}
                    />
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
            <p className="text-sm text-slate-400">This typically takes 15-30 seconds</p>
        </div>
    )
}

// ── Upload Zone ────────────────────────────────────────────────────────────────

function UploadZone({ onFile }: { onFile: (f: File) => void }) {
    const [dragging, setDragging] = useState(false)
    const inputRef = useRef<HTMLInputElement>(null)

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault()
        setDragging(false)
        const file = e.dataTransfer.files[0]
        if (file) onFile(file)
    }, [onFile])

    return (
        <div
            className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed p-12 transition-all',
                dragging ? 'border-[oklch(0.55_0.22_300)] bg-[oklch(0.97_0.04_300)]' : 'border-slate-200 bg-slate-50 hover:border-[oklch(0.7_0.1_300)] hover:bg-[oklch(0.98_0.02_300)]'
            )}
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
            <input
                ref={inputRef}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="hidden"
                onChange={(e) => { if (e.target.files?.[0]) onFile(e.target.files[0]) }}
            />
        </div>
    )
}

// ── Results View ───────────────────────────────────────────────────────────────

function ResultsView({ data, onReset }: { data: AnalysisRow; onReset: () => void }) {
    const analysis = data.analysis_result
    const riskColors = { low: 'bg-emerald-100 text-emerald-700', medium: 'bg-amber-100 text-amber-700', high: 'bg-red-100 text-red-700' }
    const [checkedWins, setCheckedWins] = useState<Set<number>>(() => {
        try {
            const stored = localStorage.getItem(`qw-${data.id}`)
            return stored ? new Set(JSON.parse(stored)) : new Set()
        } catch { return new Set() }
    })

    function toggleWin(i: number) {
        setCheckedWins(prev => {
            const next = new Set(prev)
            next.has(i) ? next.delete(i) : next.add(i)
            localStorage.setItem(`qw-${data.id}`, JSON.stringify([...next]))
            return next
        })
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Resume Analysis</h1>
                    <p className="mt-0.5 text-sm text-slate-400">{data.file_name} · {new Date(data.created_at).toLocaleDateString()}</p>
                </div>
                <button
                    onClick={onReset}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                >
                    <RotateCcw className="h-4 w-4" /> Upload New Resume
                </button>
            </div>

            {/* Section 1: Score Hero */}
            <div className="rounded-3xl border border-[oklch(0.9_0.04_300)] bg-gradient-to-br from-[oklch(0.97_0.03_300)] to-white p-8">
                <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
                    <ScoreGauge score={analysis.ats_score} />
                    <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className={cn('rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest', riskColors[data.gap_risk_level as keyof typeof riskColors] || riskColors.medium)}>
                                {data.gap_risk_level} Gap Risk
                            </span>
                            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                {analysis.red_flags?.length || 0} Issues Found
                            </span>
                        </div>
                        <p className="text-slate-600 leading-relaxed">{analysis.summary}</p>
                    </div>
                </div>
            </div>

            {/* Section 2: Red Flags */}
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
                                </div>
                                <p className="mb-3 text-sm text-slate-700">{flag.issue}</p>
                                <div className="grid gap-3 md:grid-cols-2">
                                    <div className="rounded-xl bg-red-50 p-3">
                                        <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-red-500">Current</p>
                                        <p className="text-sm text-red-700 font-mono">"{flag.original_text}"</p>
                                    </div>
                                    <div className="rounded-xl bg-emerald-50 p-3">
                                        <div className="mb-1 flex items-center justify-between">
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">Suggested Rewrite</p>
                                            <CopyButton text={flag.rewrite} />
                                        </div>
                                        <p className="text-sm text-emerald-800 font-mono">"{flag.rewrite}"</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Section 3: Gap Reframe */}
            {analysis.gap_reframe_suggestions?.length > 0 && (
                <div className="rounded-3xl border border-[oklch(0.88_0.1_300)] bg-[oklch(0.97_0.04_300)] p-6 space-y-4">
                    <div>
                        <h2 className="text-lg font-bold text-[oklch(0.3_0.1_300)]">Reframe Your Career Break</h2>
                        <p className="text-sm text-[oklch(0.5_0.1_300)]">Present your break in language that passes ATS filters</p>
                    </div>
                    {analysis.gap_reframe_suggestions.map((s, i) => (
                        <div key={i} className="rounded-2xl bg-white/80 p-4 shadow-sm space-y-2 border border-[oklch(0.93_0.05_300)]">
                            <div className="flex flex-col gap-1 md:flex-row md:items-center md:gap-3">
                                <div className="flex-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 font-mono">"{s.original}"</div>
                                <ArrowRight className="h-4 w-4 text-slate-400 shrink-0 self-center" />
                                <div className="flex-1 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 font-mono">"{s.rewritten}"</div>
                            </div>
                            <div className="flex items-start justify-between gap-2">
                                <p className="text-xs text-slate-500 leading-relaxed">{s.explanation}</p>
                                <CopyButton text={s.rewritten} />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Section 4: Missing Keywords */}
            {analysis.missing_keywords?.length > 0 && (
                <div className="space-y-4">
                    <h2 className="text-lg font-bold text-slate-900">Keywords to Add</h2>
                    <div className="flex flex-wrap gap-2">
                        {analysis.missing_keywords.map((kw, i) => (
                            <button
                                key={i}
                                onClick={() => { navigator.clipboard.writeText(kw.keyword); toast.success(`Copied "${kw.keyword}"`) }}
                                className="group relative rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-[oklch(0.7_0.1_300)] hover:bg-[oklch(0.97_0.03_300)] transition-all"
                                title={`${kw.why_important} · Add to: ${kw.where_to_add}`}
                            >
                                {kw.keyword}
                                <span className="ml-1 text-[10px] text-slate-400 font-normal">→ {kw.where_to_add}</span>
                            </button>
                        ))}
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1"><Info className="h-3 w-3" /> Click any keyword to copy it. Hover to see why it matters.</p>
                </div>
            )}

            {/* Section 5: Strengths */}
            {analysis.strengths?.length > 0 && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                    <div className="flex items-center gap-2">
                        <Star className="h-5 w-5 text-emerald-600 fill-emerald-500" />
                        <h2 className="font-bold text-emerald-800">What's Working Well</h2>
                    </div>
                    <ul className="space-y-1.5">
                        {analysis.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-emerald-700">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />
                                {s}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Section 6: Quick Wins */}
            {analysis.quick_wins?.length > 0 && (
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-amber-500" />
                        <h2 className="font-bold text-slate-900">Do These First</h2>
                        <span className="text-xs text-slate-400">Highest-impact quick wins</span>
                    </div>
                    <div className="space-y-2">
                        {analysis.quick_wins.map((win, i) => (
                            <button
                                key={i}
                                onClick={() => toggleWin(i)}
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-xl border p-3.5 text-left text-sm transition-all',
                                    checkedWins.has(i) ? 'border-emerald-200 bg-emerald-50 opacity-60' : 'border-slate-100 bg-white hover:border-slate-200'
                                )}
                            >
                                <div className={cn('mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center', checkedWins.has(i) ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300')}>
                                    {checkedWins.has(i) && <Check className="h-3 w-3 text-white" />}
                                </div>
                                <span className={checkedWins.has(i) ? 'line-through text-slate-400' : 'text-slate-700'}>
                                    <span className="font-bold text-slate-400 mr-1.5">{i + 1}.</span>{win}
                                </span>
                            </button>
                        ))}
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
        setAnalysing(true)
        setStep(0)
        setProgress(5)

        // Animate steps while AI runs
        const stepDelays = [0, 1000, 2000, 3500, 5500]
        for (let i = 0; i < STEPS.length; i++) {
            await new Promise(r => setTimeout(r, i === 0 ? 0 : 800))
            setStep(i)
            setProgress(STEP_PROGRESS[i])
        }

        const formData = new FormData()
        formData.append('resume', file)

        const result = await uploadAndAnalyseResume(formData)

        setProgress(100)
        await new Promise(r => setTimeout(r, 400))

        if (result.error) {
            toast.error(result.error)
            setAnalysing(false)
            setStep(0)
            setProgress(0)
        } else {
            setAnalysisResult(result.analysis)
            setAnalysing(false)
        }
    }

    if (analysing) {
        return (
            <div className="min-h-screen p-6 md:p-8">
                <LoadingAnalysis step={step} progress={progress} />
            </div>
        )
    }

    if (analysisResult) {
        return (
            <div className="min-h-screen p-6 md:p-8">
                <ResultsView data={analysisResult} onReset={() => setAnalysisResult(null)} />
            </div>
        )
    }

    return (
        <div className="min-h-screen space-y-10 p-6 md:p-8">
            {/* Header */}
            <div>
                <div className="mb-2 flex items-center gap-2 text-[oklch(0.55_0.22_300)]">
                    <FileSearch className="h-5 w-5" />
                    <span className="text-xs font-bold uppercase tracking-widest">AI Tool</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">Gap-Proof Your Resume</h1>
                <p className="mt-2 text-lg text-slate-500">
                    Our AI scans your resume for ATS red flags and rewrites them to pass automated filters
                </p>
            </div>

            {/* Upload Zone */}
            <UploadZone onFile={handleFile} />

            {/* Feature Callouts */}
            <div className="grid gap-4 md:grid-cols-3">
                {[
                    { icon: Shield, title: 'Gap Detection', desc: 'Finds employment gap red flags before ATS rejects you', color: 'bg-red-50 text-red-600' },
                    { icon: FileSearch, title: 'ATS Scoring', desc: 'Scores your resume 0–100 for ATS compatibility', color: 'bg-[oklch(0.95_0.04_300)] text-[oklch(0.5_0.22_300)]' },
                    { icon: Zap, title: 'Rewrite Suggestions', desc: 'Specific line-by-line fixes with copy-paste rewrites', color: 'bg-amber-50 text-amber-600' },
                ].map(({ icon: Icon, title, desc, color }) => (
                    <div key={title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div className={cn('mb-3 flex h-10 w-10 items-center justify-center rounded-xl', color)}>
                            <Icon className="h-5 w-5" />
                        </div>
                        <h3 className="font-bold text-slate-800">{title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{desc}</p>
                    </div>
                ))}
            </div>

            {/* Why This Matters */}
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0 text-amber-600" />
                    <div>
                        <h3 className="font-bold text-amber-800">Why this matters</h3>
                        <p className="mt-1 text-sm text-amber-700 leading-relaxed">
                            <strong>75% of resumes are rejected by ATS before a human sees them.</strong> Career gaps are the #1 trigger for automatic rejection. We detect every gap-related red flag and give you exact rewrites that pass ATS filters while remaining completely honest.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}
