'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { MessageSquare, TrendingUp, TrendingDown, Minus, Clock, Trash2, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getInterviewSessions, deleteInterviewSession } from '@/app/actions/interview'
import { toast } from 'sonner'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

export default function InterviewHistoryPage() {
    const [sessions, setSessions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    useEffect(() => {
        loadSessions()
    }, [])

    async function loadSessions() {
        setLoading(true)
        const { data, error } = await getInterviewSessions()
        if (error) {
            toast.error(error)
        } else {
            setSessions(data || [])
        }
        setLoading(false)
    }

    async function handleDelete() {
        if (!deletingId) return
        
        const res = await deleteInterviewSession(deletingId)
        if (res.error) {
            toast.error(res.error)
        } else {
            toast.success('Session deleted successfully')
            setSessions(prev => prev.filter(s => s.id !== deletingId))
        }
        setDeletingId(null)
        setIsConfirmOpen(false)
    }

    const scoreColor = (s: number) => s >= 70 ? 'text-emerald-600' : s >= 45 ? 'text-amber-600' : 'text-red-600'
    const scoreBg = (s: number) => s >= 70 ? 'bg-emerald-100 border-emerald-200' : s >= 45 ? 'bg-amber-100 border-amber-200' : 'bg-red-100 border-red-200'

    function modeBadge(mode: string) {
        return mode === 'gap_drill'
            ? 'bg-red-100 text-red-700 border border-red-200'
            : 'bg-[oklch(0.93_0.05_260)] text-[oklch(0.4_0.15_260)] border border-[oklch(0.85_0.08_260)]'
    }

    if (loading) return (
        <div className="flex min-h-[60vh] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
        </div>
    )

    return (
        <div className="min-h-screen space-y-6 p-6 md:p-8">
            <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                    <div className="mb-1 flex items-center gap-2 text-[oklch(0.5_0.22_260)]">
                        <MessageSquare className="h-4 w-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">Interview Prep</span>
                    </div>
                    <h1 className="text-2xl font-black text-slate-900">Past Sessions</h1>
                </div>
                <Link href="/dashboard/interview"
                    className="flex items-center gap-2 rounded-xl bg-[oklch(0.45_0.2_260)] px-4 py-2 text-sm font-bold text-white hover:bg-[oklch(0.4_0.22_260)] transition-colors">
                    + New Interview
                </Link>
            </div>

            {!sessions?.length ? (
                <div className="flex flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-slate-200 p-16 text-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                        <MessageSquare className="h-8 w-8 text-slate-400" />
                    </div>
                    <div>
                        <p className="font-bold text-slate-700">No sessions yet</p>
                        <p className="mt-1 text-sm text-slate-400">Complete your first mock interview to see your coaching history.</p>
                    </div>
                    <Link href="/dashboard/interview"
                        className="rounded-xl bg-[oklch(0.45_0.2_260)] px-6 py-3 text-sm font-bold text-white hover:bg-[oklch(0.4_0.22_260)] transition-colors">
                        Start First Interview
                    </Link>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {sessions.map((session: any, i: number) => {
                        const prev = sessions[i + 1]
                        const prevScore = prev?.overall_score
                        const currScore = session.overall_score
                        const trend = prevScore != null ? currScore - prevScore : null

                        return (
                            <div key={session.id} className="relative group rounded-2xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                                <button
                                    onClick={() => {
                                        setDeletingId(session.id)
                                        setIsConfirmOpen(true)
                                    }}
                                    className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                                    title="Delete session"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>

                                <div className="flex items-start justify-between gap-3 mb-3">
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className={cn('rounded-full px-2.5 py-0.5 text-[10px] font-bold', modeBadge(session.mode))}>
                                                {session.mode === 'gap_drill' ? 'Gap Drill' : 'Full Interview'}
                                            </span>
                                            {session.target_role && (
                                                <span className="text-xs text-slate-400">{session.target_role}</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400 flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {new Date(session.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 mr-6 md:mr-8">
                                        {trend !== null && (
                                            <span className={cn('flex items-center gap-0.5 text-xs font-bold', trend > 0 ? 'text-emerald-600' : trend < 0 ? 'text-red-500' : 'text-slate-400')}>
                                                {trend > 0 ? <TrendingUp className="h-3.5 w-3.5" /> : trend < 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <Minus className="h-3 w-3" />}
                                                {trend > 0 ? `+${trend}` : trend}
                                            </span>
                                        )}
                                        <span className={cn('rounded-xl border px-3 py-1.5 text-xl font-black', scoreBg(currScore), scoreColor(currScore))}>
                                            {currScore}
                                        </span>
                                    </div>
                                </div>

                                {/* Mini score row */}
                                {session.interview_feedback?.[0] && (
                                    <div className="flex gap-2 flex-wrap mb-3">
                                        {[
                                            { label: 'Clarity', val: session.interview_feedback[0].clarity_score },
                                            { label: 'Confidence', val: session.interview_feedback[0].confidence_score },
                                            { label: 'Gap Framing', val: session.interview_feedback[0].gap_framing_score },
                                        ].map(({ label, val }) => (
                                            <div key={label} className="text-center">
                                                <p className={cn('text-sm font-black', scoreColor(val))}>{val}</p>
                                                <p className="text-[9px] text-slate-400">{label}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <Link href={`/dashboard/interview?session=${session.id}`}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[oklch(0.85_0.08_260)] bg-[oklch(0.96_0.03_260)] px-4 py-2 text-sm font-bold text-[oklch(0.4_0.15_260)] hover:bg-[oklch(0.92_0.06_260)] transition-colors">
                                    View Report
                                </Link>
                            </div>
                        )
                    })}
                </div>
            )}

            <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your interview session,
                            answers, and coaching feedback from our servers.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
