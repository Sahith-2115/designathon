'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { saveAssessmentScores } from '@/app/actions/assessment'

export const dynamic = "force-dynamic"

const QUESTIONS = [
    { id: 1, text: "How confident do you feel about returning to a professional environment?", axis: "confidence" },
    { id: 2, text: "How up-to-date do you feel your technical skills are?", axis: "anxiety_inv" },
    { id: 3, text: "How comfortable are you discussing your career break in an interview?", axis: "confidence" },
    { id: 4, text: "How strong is your professional network right now?", axis: "anxiety_inv" },
    { id: 5, text: "How clear are you on what role you want to return to?", axis: "identity" },
    { id: 6, text: "How prepared do you feel for the job search process?", axis: "anxiety_inv" },
    { id: 7, text: "How confident are you in your ability to negotiate salary?", axis: "confidence" },
    { id: 8, text: "How connected do you feel to your professional identity?", axis: "identity" },
    { id: 9, text: "How supported do you feel in your return to work journey?", axis: "ignore" }, // Used just for vibe check
    { id: 10, text: "How motivated are you to return to work right now?", axis: "identity" },
]

const EMOJIS = [
    { val: 1, text: "😔", label: "Not at all" },
    { val: 2, text: "😐", label: "Slightly" },
    { val: 3, text: "🙂", label: "Somewhat" },
    { val: 4, text: "😊", label: "Very" },
    { val: 5, text: "🌟", label: "Extremely" }
]

export default function AssessmentPage() {
    const router = useRouter()
    const [currentIdx, setCurrentIdx] = useState(0)
    const [answers, setAnswers] = useState<Record<number, number>>({})
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [results, setResults] = useState<{ c: number, a: number, i: number, o: number } | null>(null)

    const progress = Math.round(((currentIdx) / QUESTIONS.length) * 100)
    const currentQ = QUESTIONS[currentIdx]

    async function handleSelect(val: number) {
        const nextAnswers = { ...answers, [currentQ.id]: val }
        setAnswers(nextAnswers)

        if (currentIdx < QUESTIONS.length - 1) {
            setTimeout(() => setCurrentIdx(c => c + 1), 300)
        } else {
            await calculateAndSubmit(nextAnswers)
        }
    }

    async function calculateAndSubmit(finalAnswers: Record<number, number>) {
        setIsSubmitting(true)

        // Calculate axes. val * 20 converts 1-5 scale to 20-100 score.
        const confQ = [1, 3, 7]
        const anxQ = [2, 4, 6]
        const idenQ = [5, 8, 10]

        const avg = (qs: number[]) => qs.reduce((acc, qId) => acc + (finalAnswers[qId] * 20), 0) / qs.length

        const cScore = avg(confQ)
        const aScore = avg(anxQ) // this is inverted anxiety -> actually maps to technical preparedness/network
        const iScore = avg(idenQ)

        const oScore = (cScore * 0.4) + (aScore * 0.3) + (iScore * 0.3)

        setResults({ c: cScore, a: aScore, i: iScore, o: oScore })

        await saveAssessmentScores({
            confidence_score: cScore,
            workplace_anxiety_score: 100 - aScore, // store true anxiety
            identity_score: iScore,
            overall_readiness: oScore
        })

        setTimeout(() => {
            router.push('/dashboard')
        }, 4000)
    }

    if (results) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center animate-in fade-in zoom-in duration-500">
                <div className="mb-6 rounded-full bg-emerald-100 p-4">
                    <CheckCircle2 className="h-12 w-12 text-emerald-600" />
                </div>
                <h1 className="mb-2 text-3xl font-black text-[oklch(0.2_0.05_280)]">Assessment Complete!</h1>
                <p className="mb-8 text-lg font-medium text-[oklch(0.4_0.05_280)]">Let's look at your baseline.</p>

                <div className="flex gap-4 mb-8">
                    <div className="rounded-xl border p-4 text-center bg-white shadow-sm w-32">
                        <div className="text-3xl font-black text-[oklch(0.55_0.22_300)]">{Math.round(results.c)}%</div>
                        <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Confidence</div>
                    </div>
                    <div className="rounded-xl border p-4 text-center bg-white shadow-sm w-32">
                        <div className="text-3xl font-black text-[oklch(0.55_0.22_300)]">{Math.round(results.i)}%</div>
                        <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Identity Clarity</div>
                    </div>
                </div>

                <p className="text-sm font-medium text-slate-500 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" /> Redirecting to dashboard...
                </p>
            </div>
        )
    }

    return (
        <div className="mx-auto max-w-2xl px-6 py-24">
            <div className="mb-12">
                <div className="mb-2 flex justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                    <span>Question {currentIdx + 1} of {QUESTIONS.length}</span>
                    <span>{progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                        className="h-full bg-[oklch(0.55_0.22_300)] transition-all duration-500 ease-out"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>

            <div className="min-h-[300px]" key={currentQ.id}>
                <h2 className="mb-12 text-center text-3xl font-bold leading-tight text-[oklch(0.2_0.05_280)] animate-in slide-in-from-right-8 fade-in duration-300">
                    "{currentQ.text}"
                </h2>

                {isSubmitting ? (
                    <div className="flex justify-center text-[oklch(0.55_0.22_300)]">
                        <Loader2 className="h-8 w-8 animate-spin" />
                    </div>
                ) : (
                    <div className="flex flex-wrap justify-center gap-4 sm:gap-6 animate-in slide-in-from-bottom-8 fade-in duration-500 delay-150 fill-mode-backwards">
                        {EMOJIS.map((e) => (
                            <button
                                key={e.val}
                                onClick={() => handleSelect(e.val)}
                                className="group flex flex-col items-center gap-3 transition-transform hover:-translate-y-1 hover:scale-105 active:scale-95"
                            >
                                <div className={cn(
                                    "flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-sm transition-all duration-200",
                                    answers[currentQ.id] === e.val
                                        ? "bg-[oklch(0.95_0.05_300)] ring-4 ring-[oklch(0.55_0.22_300)] ring-offset-2 scale-110"
                                        : "bg-white border border-slate-200 hover:border-[oklch(0.8_0.1_300)] hover:bg-[oklch(0.98_0.02_300)]"
                                )}>
                                    {e.text}
                                </div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-600">
                                    {e.label}
                                </span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    )
}
