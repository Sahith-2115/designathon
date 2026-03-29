'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
    Briefcase, Target, ChevronRight, ChevronDown, ChevronUp,
    MessageSquare, CheckCircle2, Clock, Copy, Check,
    RotateCcw, Zap, AlertTriangle, Star, ArrowRight,
    TrendingUp, Eye, ThumbsUp, ThumbsDown, Plus
} from 'lucide-react'
import { cn } from '@/lib/utils'
import {
    getInterviewQuestions,
    createInterviewSession,
    saveInterviewAnswer,
    deleteInterviewAnswer,
    analyseInterview,
    addNextStepToRoadmap,
    getInterviewSessions,
} from '@/app/actions/interview'
import { scoreAnswerLocally, getFollowUpQuestion } from '@/lib/interview-scorer'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Question {
    id: string
    category: string
    question: string
    difficulty: string
    tips: string
}

interface AnswerRecord {
    questionId: string
    questionText: string
    answerText: string
    localScore: number
    localFlags: string[]
    wordCount: number
    hasMetrics: boolean
    hasGapMention: boolean
    hasLearningMention: boolean
    fillerCount: number
}

type AppState = 'setup' | 'interview' | 'analysing' | 'results'

// ── Helpers ───────────────────────────────────────────────────────────────────

function categoryLabel(cat: string) {
    const labels: Record<string, string> = {
        career_gap: 'Career Gap',
        confidence: 'Confidence',
        role_readiness: 'Role Readiness',
        work_life_balance: 'Work-Life Balance',
        leadership_after_return: 'Leadership',
    }
    return labels[cat] || cat
}

function categoryColor(cat: string) {
    const colors: Record<string, string> = {
        career_gap: 'bg-red-100 text-red-700 border-red-200',
        confidence: 'bg-blue-100 text-blue-700 border-blue-200',
        role_readiness: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        work_life_balance: 'bg-purple-100 text-purple-700 border-purple-200',
        leadership_after_return: 'bg-amber-100 text-amber-700 border-amber-200',
    }
    return colors[cat] || 'bg-slate-100 text-slate-700'
}

function CopyButton({ text }: { text: string }) {
    const [copied, setCopied] = useState(false)
    return (
        <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000) }}
            className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors">
            {copied ? <><Check className="h-3 w-3 text-emerald-500" /> Copied!</> : <><Copy className="h-3 w-3" /> Copy</>}
        </button>
    )
}

// ── Analysis Loading ───────────────────────────────────────────────────────────

const ANALYSIS_STEPS = [
    'Reviewing your answers...',
    'Analysing gap framing...',
    'Evaluating confidence signals...',
    'Generating coaching report...',
]

function AnalysisLoader({ step, progress }: { step: number; progress: number }) {
    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-8 p-8">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[oklch(0.95_0.05_260)] ring-4 ring-[oklch(0.85_0.1_260)/0.3]">
                <MessageSquare className="h-10 w-10 text-[oklch(0.5_0.22_260)] animate-pulse" />
            </div>
            <div className="w-full max-w-md space-y-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.22_260)] to-[oklch(0.45_0.25_300)] transition-all duration-700"
                        style={{ width: `${progress}%` }} />
                </div>
                <div className="space-y-2">
                    {ANALYSIS_STEPS.map((s, i) => (
                        <div key={i} className={cn('flex items-center gap-2 text-sm transition-all', i === step ? 'font-bold text-[oklch(0.4_0.15_260)]' : i < step ? 'text-slate-400 line-through' : 'text-slate-300')}>
                            {i < step ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> :
                                i === step ? <div className="h-4 w-4 rounded-full border-2 border-[oklch(0.55_0.22_260)] border-t-transparent animate-spin" /> :
                                    <div className="h-4 w-4 rounded-full border border-slate-200" />}
                            {s}
                        </div>
                    ))}
                </div>
            </div>
            <p className="text-sm text-slate-400">Analysing {ANALYSIS_STEPS.length} dimensions of your responses...</p>
        </div>
    )
}

// ── Score Gauge SVG ────────────────────────────────────────────────────────────

function ScoreRing({ score, label, size = 80 }: { score: number; label: string; size?: number }) {
    const r = (size / 2) - 8
    const circ = 2 * Math.PI * r
    const dash = (score / 100) * circ
    const color = score >= 70 ? '#16a34a' : score >= 45 ? '#d97706' : '#dc2626'
    return (
        <div className="flex flex-col items-center gap-1">
            <div className="relative" style={{ width: size, height: size }}>
                <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e5e7eb" strokeWidth="7" />
                    <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="7"
                        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                        style={{ transition: 'stroke-dasharray 1s ease' }} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-black" style={{ color }}>{score}</span>
                </div>
            </div>
            <span className="text-center text-[10px] font-semibold text-slate-500">{label}</span>
        </div>
    )
}

// ── Gap Narrative Badge ────────────────────────────────────────────────────────

function GapNarrativeBadge({ rating }: { rating: string }) {
    const cfg: Record<string, { label: string; style: string }> = {
        strong: { label: '✓ Strong Gap Narrative', style: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
        adequate: { label: '~ Adequate Gap Narrative', style: 'bg-blue-100 text-blue-700 border-blue-200' },
        needs_work: { label: '⚠ Needs Work', style: 'bg-amber-100 text-amber-700 border-amber-200' },
        concerning: { label: '✕ Concerning Gap Framing', style: 'bg-red-100 text-red-700 border-red-200' },
    }
    const c = cfg[rating] || cfg.needs_work
    return <span className={cn('inline-flex items-center rounded-full border px-3 py-1 text-sm font-bold', c.style)}>{c.label}</span>
}

// ── Results Dashboard ──────────────────────────────────────────────────────────

function ResultsDashboard({ feedback, sessionId, onRetry }: { feedback: any; sessionId: string; onRetry: () => void }) {
    const router = useRouter()
    const [expandedAnswer, setExpandedAnswer] = useState<number | null>(null)
    const [addedSteps, setAddedSteps] = useState<Set<number>>(new Set())

    async function handleAddToRoadmap(step: string, i: number) {
        const res = await addNextStepToRoadmap(step)
        if (res.error) { toast.error(res.error); return }
        setAddedSteps(prev => new Set(prev).add(i))
        toast.success('Added to your roadmap!')
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Interview Coaching Report</h1>
                    <p className="mt-0.5 text-sm text-slate-400">AI-generated returnship analysis</p>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => router.push('/dashboard/interview/history')}
                        className="flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                        <Clock className="h-4 w-4" /> History
                    </button>
                    <button onClick={onRetry}
                        className="flex items-center gap-1.5 rounded-xl border border-[oklch(0.7_0.1_260)] bg-[oklch(0.97_0.03_260)] px-3 py-2 text-sm font-bold text-[oklch(0.4_0.15_260)] hover:bg-[oklch(0.94_0.05_260)]">
                        <RotateCcw className="h-4 w-4" /> Practice Again
                    </button>
                </div>
            </div>

            {/* Score Overview */}
            <div className="rounded-3xl border border-[oklch(0.9_0.04_260)] bg-gradient-to-br from-[oklch(0.97_0.03_260)] to-white p-6 space-y-5">
                <div className="flex flex-wrap items-center gap-4 justify-center md:justify-start">
                    <ScoreRing score={feedback.overall_score} label="Overall" size={96} />
                    <div className="h-12 w-px bg-slate-200 hidden md:block" />
                    <ScoreRing score={feedback.clarity_score} label="Clarity" size={72} />
                    <ScoreRing score={feedback.confidence_score} label="Confidence" size={72} />
                    <ScoreRing score={feedback.gap_framing_score} label="Gap Framing" size={72} />
                    <ScoreRing score={feedback.role_readiness_score} label="Role Readiness" size={72} />
                </div>
                <div className="border-t border-slate-100 pt-4 space-y-2">
                    <GapNarrativeBadge rating={feedback.gap_narrative_rating} />
                    {feedback.gap_narrative_feedback && (
                        <p className="text-sm text-slate-600 leading-relaxed">{feedback.gap_narrative_feedback}</p>
                    )}
                </div>
            </div>

            {/* Recruiter Impression */}
            {feedback.recruiter_impression && (
                <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-5">
                    <div className="flex items-start gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                            <Eye className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                            <p className="font-bold text-amber-800 mb-1">How a Recruiter Read Your Answers</p>
                            <p className="text-sm text-amber-700 leading-relaxed italic">"{feedback.recruiter_impression}"</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Risky Phrases */}
            {feedback.risky_phrases?.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-lg font-bold text-slate-900">Phrases to Avoid</h2>
                    <div className="space-y-3">
                        {feedback.risky_phrases.map((rp: any, i: number) => (
                            <div key={i} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm space-y-2">
                                <div className="rounded-lg bg-red-50 px-3 py-2 font-mono text-sm text-red-700">"{rp.phrase}"</div>
                                <p className="text-sm text-slate-600">{rp.risk}</p>
                                <div className="flex items-start justify-between gap-2">
                                    <div className="rounded-lg bg-emerald-50 px-3 py-2 flex-1 font-mono text-sm text-emerald-700">"{rp.better_version}"</div>
                                    <CopyButton text={rp.better_version} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Answer-by-Answer Review */}
            {feedback.improved_answers?.length > 0 && (
                <div className="space-y-3">
                    <h2 className="text-lg font-bold text-slate-900">Answer-by-Answer Review</h2>
                    <div className="space-y-2">
                        {feedback.improved_answers.map((ia: any, i: number) => (
                            <div key={i} className="rounded-2xl border border-slate-100 bg-white overflow-hidden shadow-sm">
                                <button className="flex w-full items-center justify-between p-4 text-left hover:bg-slate-50 transition-colors"
                                    onClick={() => setExpandedAnswer(expandedAnswer === i ? null : i)}>
                                    <span className="font-semibold text-slate-700 text-sm">{ia.question}</span>
                                    {expandedAnswer === i ? <ChevronUp className="h-4 w-4 text-slate-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-slate-400 shrink-0" />}
                                </button>
                                {expandedAnswer === i && (
                                    <div className="border-t border-slate-100 p-4 space-y-4">
                                        <div>
                                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Your Answer</p>
                                            <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3 leading-relaxed">{ia.original_answer}</p>
                                        </div>
                                        <div>
                                            <div className="flex items-center justify-between mb-1">
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-500">Improved Version</p>
                                                <CopyButton text={ia.better_answer} />
                                            </div>
                                            <p className="text-sm text-emerald-800 bg-emerald-50 rounded-xl p-3 leading-relaxed">{ia.better_answer}</p>
                                        </div>
                                        {ia.what_changed && (
                                            <div>
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-500 mb-1">What Changed</p>
                                                <p className="text-sm text-blue-700 leading-relaxed">{ia.what_changed}</p>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Strengths & Weaknesses */}
            <div className="grid gap-4 md:grid-cols-2">
                {feedback.strengths?.length > 0 && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-3">
                        <div className="flex items-center gap-2">
                            <ThumbsUp className="h-5 w-5 text-emerald-600" />
                            <h3 className="font-bold text-emerald-800">Strengths</h3>
                        </div>
                        <ul className="space-y-1.5">
                            {feedback.strengths.map((s: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-emerald-700">
                                    <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-500" />{s}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
                {feedback.weaknesses?.length > 0 && (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 space-y-3">
                        <div className="flex items-center gap-2">
                            <ThumbsDown className="h-5 w-5 text-amber-600" />
                            <h3 className="font-bold text-amber-800">Areas to Improve</h3>
                        </div>
                        <ul className="space-y-1.5">
                            {feedback.weaknesses.map((w: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-sm text-amber-700">
                                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-500" />{w}
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>

            {/* Next Steps */}
            {feedback.next_steps?.length > 0 && (
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-[oklch(0.55_0.22_260)]" />
                        <h2 className="font-bold text-slate-900">Your Next Steps</h2>
                    </div>
                    <div className="space-y-2">
                        {feedback.next_steps.map((step: string, i: number) => (
                            <div key={i} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-white p-3.5 shadow-sm">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[oklch(0.93_0.05_260)] text-xs font-black text-[oklch(0.45_0.15_260)]">{i + 1}</span>
                                <span className="flex-1 text-sm text-slate-700">{step}</span>
                                <button
                                    onClick={() => handleAddToRoadmap(step, i)}
                                    disabled={addedSteps.has(i)}
                                    className={cn('flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors', addedSteps.has(i) ? 'bg-emerald-100 text-emerald-600' : 'bg-[oklch(0.93_0.05_260)] text-[oklch(0.45_0.15_260)] hover:bg-[oklch(0.88_0.08_260)]')}>
                                    {addedSteps.has(i) ? <><Check className="h-3 w-3" /> Added!</> : <><Plus className="h-3 w-3" /> Add to Roadmap</>}
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    )
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function InterviewPage() {
    const [appState, setAppState] = useState<AppState>('setup')
    const [mode, setMode] = useState<'standard' | 'gap_drill'>('standard')
    const [questions, setQuestions] = useState<Question[]>([])
    const [currentQ, setCurrentQ] = useState(0)
    const [answer, setAnswer] = useState('')
    const [followUpAnswer, setFollowUpAnswer] = useState('')
    const [followUpQ, setFollowUpQ] = useState<string | null>(null)
    const [showFollowUp, setShowFollowUp] = useState(false)
    const [tipsOpen, setTipsOpen] = useState(false)
    const sessionIdRef = useRef<string | null>(null)
    const sessionCreatedRef = useRef(false)
    const lastFollowUpIndex = useRef(-99)
    const [answerHistory, setAnswerHistory] = useState<Record<number, string>>({})
    const [answers, setAnswers] = useState<AnswerRecord[]>([])
    const [liveScore, setLiveScore] = useState<ReturnType<typeof scoreAnswerLocally> | null>(null)
    const [analysisStep, setAnalysisStep] = useState(0)
    const [analysisProgress, setAnalysisProgress] = useState(0)
    const [feedback, setFeedback] = useState<any>(null)

    // Live scoring — debounced
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    useEffect(() => {
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            if (answer.trim().length > 5) {
                setLiveScore(scoreAnswerLocally(answer, questions[currentQ]?.question || ''))
            } else {
                setLiveScore(null)
            }
        }, 500)
        return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
    }, [answer, currentQ, questions])

    async function handleStart() {
        if (sessionCreatedRef.current) return
        sessionCreatedRef.current = true

        const qRes = await getInterviewQuestions(mode)
        if (qRes.error || !qRes.data?.length) { 
            toast.error('Failed to load questions. Please try again.')
            sessionCreatedRef.current = false
            return 
        }

        // We need a real user profile for target_role; use blank for now
        const sRes = await createInterviewSession(mode, '')
        if (sRes.error || !sRes.data) { 
            toast.error('Failed to start session.')
            sessionCreatedRef.current = false
            return 
        }

        setQuestions(qRes.data)
        sessionIdRef.current = sRes.data.id
        setCurrentQ(0)
        setAnswer('')
        setFollowUpAnswer('')
        setFollowUpQ(null)
        setShowFollowUp(false)
        setAnswers([])
        setAppState('interview')
    }

    async function handleNext() {
        const q = questions[currentQ]
        const fullAnswer = showFollowUp && followUpAnswer.trim()
            ? `${answer} [Follow-up: ${followUpAnswer}]`
            : answer

        const scored = scoreAnswerLocally(fullAnswer, q.question)

        // Save to answer history map
        setAnswerHistory(prev => ({ ...prev, [currentQ]: fullAnswer }))

        // Check if follow-up should be shown first (before saving anything)
        // Skip follow-up if we are revisiting a question OR if we showed one in the last 2 questions
        const isRevisiting = !!answers.find(a => a.questionId === q.id)
        if (!showFollowUp && !isRevisiting && (currentQ - lastFollowUpIndex.current >= 3 || lastFollowUpIndex.current === -99)) {
            const fq = getFollowUpQuestion(answer, scored.flags, q.category, scored.score)
            if (fq) {
                setFollowUpQ(fq)
                setShowFollowUp(true)
                lastFollowUpIndex.current = currentQ
                return // Don't advance or save yet
            }
        }

        // Save answer (happens exactly once per question, either initially or after follow-up)
        const currentSessionId = sessionIdRef.current
        if (currentSessionId) {
            await saveInterviewAnswer(
                currentSessionId, q.id, q.question, fullAnswer,
                scored.score, scored.flags, scored.wordCount,
                scored.hasMetrics, scored.hasGapMention,
                scored.hasLearningMention, scored.fillerCount
            )
        }

        const record: AnswerRecord = {
            questionId: q.id, questionText: q.question, answerText: fullAnswer,
            localScore: scored.score, localFlags: scored.flags, wordCount: scored.wordCount,
            hasMetrics: scored.hasMetrics, hasGapMention: scored.hasGapMention,
            hasLearningMention: scored.hasLearningMention, fillerCount: scored.fillerCount,
        }
        const updatedAnswers = [...answers, record]
        setAnswers(updatedAnswers)

        // Advance
        if (currentQ < questions.length - 1) {
            setCurrentQ(i => i + 1)
            setAnswer('')
            setFollowUpAnswer('')
            setFollowUpQ(null)
            setShowFollowUp(false)
            setTipsOpen(false)
            setLiveScore(null)
        } else {
            // Last question — run analysis
            await runAnalysis(updatedAnswers)
        }
    }

    async function handleBack() {
        if (currentQ === 0) return
        
        const prevQ = currentQ - 1
        const qId = questions[prevQ].id
        const currentSessionId = sessionIdRef.current
        
        // Delete previously saved row from DB
        if (currentSessionId) {
            await deleteInterviewAnswer(currentSessionId, qId)
        }
        
        // Restore state
        const restoredAnswer = answerHistory[prevQ] || ""
        setAnswer(restoredAnswer)
        
        // Remove it from saved answers array so it doesn't duplicate on next Next
        setAnswers(prev => prev.filter(a => a.questionId !== qId))
        
        setCurrentQ(prevQ)
        setLiveScore(scoreAnswerLocally(restoredAnswer, questions[prevQ]?.question || ""))
        setShowFollowUp(false)
        setFollowUpQ(null)
        setFollowUpAnswer("")
    }

    async function runAnalysis(_ans: AnswerRecord[]) {
        const currentSessionId = sessionIdRef.current
        if (!currentSessionId) return
        
        console.log("Session ID:", currentSessionId)
        console.log("Answers collected:", _ans)
        
        setAppState('analysing')

        // Animate steps while AI call runs in parallel
        const stepPromise = (async () => {
            for (let i = 0; i < ANALYSIS_STEPS.length; i++) {
                setAnalysisStep(i)
                setAnalysisProgress((i / ANALYSIS_STEPS.length) * 90)
                await new Promise(r => setTimeout(r, 1200))
            }
        })()

        const [, aiRes] = await Promise.all([stepPromise, analyseInterview(currentSessionId)])

        setAnalysisProgress(100)
        await new Promise(r => setTimeout(r, 500))

        if (aiRes.error === 'RATE_LIMIT_EXCEEDED') {
            toast.error("You've used all 3 interview AI calls for today. Resets at midnight.", {
                description: "Master your current answers while you wait for the next slot!",
                duration: 5000,
            })
            setAppState('interview')
            return
        }

        if (aiRes.error || !aiRes.data) {
            toast.error(aiRes.error || 'Analysis failed. Please try again.')
            setAppState('interview')
            return
        }

        setFeedback(aiRes.data)
        setAppState('results')
    }

    function handleRetry() {
        setAppState('setup')
        setFeedback(null)
        setAnswers([])
        sessionIdRef.current = null
        sessionCreatedRef.current = false
        setCurrentQ(0)
        setAnswer('')
    }

    const wordCount = answer.trim().split(/\s+/).filter(Boolean).length

    // ── STATE 3: Analysing ─────────────────────────────────────────────────────
    if (appState === 'analysing') {
        return (
            <div className="min-h-screen p-6 md:p-8">
                <AnalysisLoader step={analysisStep} progress={analysisProgress} />
            </div>
        )
    }

    // ── STATE 4: Results ───────────────────────────────────────────────────────
    if (appState === 'results' && feedback && sessionIdRef.current) {
        return (
            <div className="min-h-screen p-6 md:p-8">
                <ResultsDashboard feedback={feedback} sessionId={sessionIdRef.current} onRetry={handleRetry} />
            </div>
        )
    }

    // ── STATE 2: Interview in progress ─────────────────────────────────────────
    if (appState === 'interview' && questions.length > 0) {
        const q = questions[currentQ]
        const canAdvance = answer.trim().length >= 10 && (!showFollowUp || followUpAnswer.trim().length >= 10);


        return (
            <div className="min-h-screen p-6 md:p-8 max-w-2xl mx-auto">
                {/* Progress */}
                <div className="mb-6 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                        <span className="font-bold text-slate-700">Question {currentQ + 1} of {questions.length}</span>
                        <span className="text-slate-400">{Math.round(((currentQ) / questions.length) * 100)}% complete</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-[oklch(0.55_0.22_260)] to-[oklch(0.45_0.25_300)] transition-all duration-500"
                            style={{ width: `${((currentQ) / questions.length) * 100}%` }} />
                    </div>
                </div>

                {/* Question card */}
                <div className="rounded-3xl border border-[oklch(0.9_0.04_260)] bg-gradient-to-br from-[oklch(0.97_0.03_260)] to-white p-6 mb-5 space-y-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn('rounded-full border px-2.5 py-0.5 text-xs font-bold', categoryColor(q.category))}>
                            {categoryLabel(q.category)}
                        </span>
                        <span className="text-xs text-slate-400 capitalize">{q.difficulty}</span>
                    </div>
                    <p className="text-xl font-bold text-slate-900 leading-snug">{q.question}</p>

                    {/* Tips accordion */}
                    {q.tips && (
                        <button onClick={() => setTipsOpen(o => !o)}
                            className="flex items-center gap-1.5 text-xs font-semibold text-[oklch(0.5_0.15_260)] hover:text-[oklch(0.4_0.2_260)] transition-colors">
                            {tipsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                            Tips for this question
                        </button>
                    )}
                    {tipsOpen && q.tips && (
                        <div className="rounded-xl bg-[oklch(0.93_0.05_260)]/60 p-3 text-sm text-[oklch(0.4_0.15_260)] leading-relaxed border border-[oklch(0.88_0.08_260)]">
                            {q.tips}
                        </div>
                    )}
                </div>

                {/* Answer textarea */}
                <textarea
                    id="interview-answer-input"
                    name="interview-answer-input"
                    value={answer}
                    onChange={e => setAnswer(e.target.value)}
                    rows={7}
                    placeholder="Type your answer here... Speak naturally, as if in a real interview."
                    className="w-full resize-none rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800 placeholder-slate-400 focus:border-[oklch(0.6_0.15_260)] focus:outline-none focus:ring-2 focus:ring-[oklch(0.7_0.1_260)] transition-all shadow-sm"
                />

                {/* Live feedback panel */}
                {liveScore && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        <span className={cn('rounded-full border px-2.5 py-1 text-xs font-semibold', wordCount >= 60 && wordCount <= 200 ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : wordCount >= 30 ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-red-50 border-red-200 text-red-700')}>
                            {wordCount} words {wordCount < 30 ? '— too short' : wordCount > 200 ? '— consider trimming' : '✓'}
                        </span>
                        {liveScore.hasMetrics && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">✓ Metrics</span>}
                        {liveScore.hasLearningMention && <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">✓ Learning</span>}
                        {liveScore.flags.includes('filler_words') && <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-600">⚠ Filler words</span>}
                        {liveScore.flags.includes('weak_language') && <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-600">⚠ Weak language</span>}
                    </div>
                )}

                {/* Follow-up question */}
                {showFollowUp && followUpQ && (
                    <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-3">
                        <div className="flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-600 shrink-0" />
                            <p className="text-sm font-semibold text-amber-800">Follow-up: {followUpQ}</p>
                        </div>
                        <textarea
                            id="interview-followup-input"
                            name="interview-followup-input"
                            value={followUpAnswer}
                            onChange={e => setFollowUpAnswer(e.target.value)}
                            rows={3}
                            placeholder="Answer the follow-up question..."
                            className="w-full resize-none rounded-xl border border-amber-200 bg-white p-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-300"
                        />
                    </div>
                )}

                {/* Action buttons */}
                <div className="mt-5 flex w-full gap-3">
                    {currentQ > 0 && (
                        <button
                            onClick={handleBack}
                            className="flex items-center justify-center rounded-2xl border-2 border-slate-200 bg-white px-6 text-base font-bold text-slate-600 transition-all hover:border-[oklch(0.55_0.22_260)] hover:text-[oklch(0.45_0.2_260)] hover:shadow-md"
                        >
                            ← Back
                        </button>
                    )}
                    <button
                        onClick={handleNext}
                        disabled={!canAdvance}
                        className={cn('flex flex-1 items-center justify-center gap-2 rounded-2xl p-4 text-base font-bold transition-all', canAdvance ? 'bg-[oklch(0.45_0.2_260)] text-white hover:bg-[oklch(0.4_0.22_260)] shadow-md hover:shadow-lg' : 'bg-slate-100 text-slate-400 cursor-not-allowed')}
                    >
                        {currentQ < questions.length - 1 ? <>Next Question <ChevronRight className="h-5 w-5" /></> : <>Submit & Get Report <ArrowRight className="h-5 w-5" /></>}
                    </button>
                </div>
                {!canAdvance && <p className="mt-2 text-center text-xs text-slate-400">Write at least 30 words to continue</p>}
            </div>
        )
    }

    // ── STATE 1: Setup ─────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen space-y-8 p-6 md:p-8">
            <div>
                <div className="mb-2 flex items-center gap-2 text-[oklch(0.5_0.22_260)]">
                    <MessageSquare className="h-5 w-5" />
                    <span className="text-xs font-bold uppercase tracking-widest">AI Tool</span>
                </div>
                <h1 className="text-3xl font-black tracking-tight text-slate-900">Mock Interview Coach</h1>
                <p className="mt-2 text-lg text-slate-500">Returnship-focused interview prep designed specifically for career returners</p>
            </div>

            {/* Mode cards */}
            <div className="grid gap-4 md:grid-cols-2">
                <button onClick={() => setMode('standard')}
                    className={cn('relative rounded-3xl border-2 p-6 text-left transition-all hover:shadow-md', mode === 'standard' ? 'border-[oklch(0.55_0.22_260)] bg-[oklch(0.96_0.04_260)]' : 'border-slate-200 bg-white hover:border-slate-300')}>
                    <div className="absolute top-4 right-4">
                        <span className="rounded-full bg-[oklch(0.45_0.2_260)] px-2.5 py-0.5 text-[10px] font-bold text-white">Recommended</span>
                    </div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[oklch(0.9_0.06_260)]">
                        <Briefcase className="h-6 w-6 text-[oklch(0.45_0.2_260)]" />
                    </div>
                    <h3 className="text-lg font-black text-slate-900">Full Interview</h3>
                    <p className="mt-1 text-sm text-slate-500">5 questions across all categories. Full AI coaching report at the end.</p>
                    <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-slate-400">
                        <Clock className="h-3.5 w-3.5" /> ~10 minutes
                    </div>
                </button>

                <button onClick={() => setMode('gap_drill')}
                    className={cn('relative rounded-3xl border-2 p-6 text-left transition-all hover:shadow-md', mode === 'gap_drill' ? 'border-[oklch(0.55_0.22_260)] bg-[oklch(0.96_0.04_260)]' : 'border-slate-200 bg-white hover:border-slate-300')}>
                    <div className="absolute top-4 right-4">
                        <span className="rounded-full bg-red-500 px-2.5 py-0.5 text-[10px] font-bold text-white">Most Important</span>
                    </div>
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50">
                        <Target className="h-6 w-6 text-red-600" />
                    </div>
                    <h3 className="text-lg font-black text-slate-900">Gap Explanation Drill</h3>
                    <p className="mt-1 text-sm text-slate-500">Focus on the 3 hardest questions returners face. Master your gap narrative.</p>
                    <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-slate-400">
                        <Clock className="h-3.5 w-3.5" /> ~5 minutes
                    </div>
                </button>
            </div>

            <button onClick={handleStart}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[oklch(0.45_0.2_260)] p-4 text-base font-bold text-white shadow-md hover:bg-[oklch(0.4_0.22_260)] hover:shadow-lg transition-all">
                Start Interview <ChevronRight className="h-5 w-5" />
            </button>

            {/* Feature callouts */}
            <div className="grid gap-4 md:grid-cols-3">
                {[
                    { icon: Zap, title: 'Real-Time Feedback', desc: 'Live scoring as you type — word count, metrics, filler word detection', color: 'bg-amber-50 text-amber-600' },
                    { icon: TrendingUp, title: 'AI Coaching Report', desc: 'Deep analysis with risky phrases, improved answers, and recruiter impression', color: 'bg-[oklch(0.95_0.04_260)] text-[oklch(0.5_0.22_260)]' },
                    { icon: Target, title: 'Gap-First Design', desc: 'Every question and tip designed for returners explaining career breaks', color: 'bg-red-50 text-red-600' },
                ].map(({ icon: Icon, title, desc, color }) => (
                    <div key={title} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                        <div className={cn('mb-3 flex h-10 w-10 items-center justify-center rounded-xl', color)}><Icon className="h-5 w-5" /></div>
                        <h3 className="font-bold text-slate-800">{title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{desc}</p>
                    </div>
                ))}
            </div>

            <div className="flex justify-center">
                <button onClick={() => window.location.href = '/dashboard/interview/history'}
                    className="flex items-center gap-2 text-sm font-semibold text-slate-400 hover:text-slate-600 transition-colors">
                    <Clock className="h-4 w-4" /> View past sessions
                </button>
            </div>
        </div>
    )
}
