'use client'

import { useState, useEffect } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import Link from 'next/link'
import { formatSalary } from '@/lib/salary/salary-data'
import { ArrowLeft, TrendingUp, Calendar, ChevronRight } from 'lucide-react'

export default function NegotiationHistoryPage() {
    const [sessions, setSessions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function fetchHistory() {
            const supabase = createBrowserClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
            )
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data } = await supabase
                .from('negotiation_sessions')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })

            if (data) setSessions(data)
            setLoading(false)
        }
        fetchHistory()
    }, [])

    if (loading) return <div className="p-8 text-center text-slate-400">Loading history...</div>

    return (
        <div className="min-h-screen p-6 md:p-8 max-w-5xl mx-auto space-y-6">
            <Link href="/dashboard/negotiate" className="inline-flex items-center text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Simulator
            </Link>

            <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[oklch(0.95_0.05_260)]">
                    <TrendingUp className="h-6 w-6 text-[oklch(0.55_0.22_260)]" />
                </div>
                <div>
                    <h1 className="text-2xl font-black text-slate-900">Negotiation History</h1>
                    <p className="text-sm text-slate-500">Track your improvement in salary negotiations</p>
                </div>
            </div>

            {sessions.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
                    <p className="text-slate-500">No negotiation sessions yet.</p>
                </div>
            ) : (
                <div className="grid gap-4">
                    {sessions.map((s, i) => (
                        <div key={i} className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 hover:border-[oklch(0.7_0.15_260)] transition-all">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-slate-800">{s.target_role}</h3>
                                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">{s.status === 'completed' ? 'Finished' : 'Incomplete'}</span>
                                    {s.outcome_type && (
                                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest ${
                                            s.outcome_type === 'excellent' ? 'bg-emerald-100 text-emerald-700' :
                                            s.outcome_type === 'good' ? 'bg-emerald-50 text-emerald-600' :
                                            s.outcome_type === 'fair' ? 'bg-amber-100 text-amber-700' :
                                            'bg-red-100 text-red-700'
                                        }`}>
                                            {s.outcome_type}
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-4 text-xs font-semibold text-slate-400">
                                    <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(s.created_at).toLocaleDateString()}</span>
                                    <span>{s.industry}</span>
                                </div>
                            </div>

                            <div className="flex items-center gap-6">
                                <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Final Score</p>
                                    <p className="text-xl font-black text-slate-800">{s.overall_score || '--'}/100</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Outcome</p>
                                    <p className="text-xl font-black text-slate-800">{s.final_outcome ? formatSalary(s.final_outcome) : '--'}</p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
