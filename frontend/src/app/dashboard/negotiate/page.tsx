'use client'

import { useState, useEffect, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { getSalaryRange, formatSalary } from '@/lib/salary/salary-data'
import { scoreUserMessage } from '@/lib/negotiation-scorer'
import { createNegotiationSession, sendNegotiationMessage, analyseNegotiation } from '@/app/actions/negotiate'
import { ChevronRight, ArrowRight, TrendingUp, HelpCircle, User, Bot, Loader2, Award, Zap, AlertTriangle, MessageSquare, CheckCircle2, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

type ModelState = 'setup' | 'negotiating' | 'analysing' | 'results'

export default function NegotiatePage() {
    const [pageState, setPageState] = useState<ModelState>('setup')
    const [profile, setProfile] = useState<any>(null)
    const [marketData, setMarketData] = useState<{ min: number, max: number, median: number } | null>(null)
    
    // Setup State
    const [userTarget, setUserTarget] = useState<number>(0)
    const [scenario, setScenario] = useState<'standard' | 'lowball' | 'strong'>('standard')
    
    // Active Negotiating State
    const [sessionId, setSessionId] = useState<string>('')
    const [messages, setMessages] = useState<{ role: 'user' | 'manager', content: string }[]>([])
    const [input, setInput] = useState('')
    const [sending, setSending] = useState(false)
    const [liveScore, setLiveScore] = useState(50)
    const [liveFeedback, setLiveFeedback] = useState<string[]>([])
    
    const [initialOffer, setInitialOffer] = useState(0)
    const chatEndRef = useRef<HTMLDivElement>(null)

    // Results State
    const [report, setReport] = useState<any>(null)

    console.log("Current messages:", messages)

    useEffect(() => {
        async function loadProfile() {
            const supabase = createBrowserClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
            )
            const { data: { user } } = await supabase.auth.getUser()
            if (!user) return

            const { data: p } = await supabase
                .from('profiles')
                .select('target_role, industry, years_experience')
                .eq('id', user.id)
                .single()

            if (p) {
                setProfile(p)
                const role = p.target_role || 'Software Engineer'
                const ind = p.industry || 'Technology'
                const exp = p.years_experience || '4-7 years'
                const md = getSalaryRange(role, ind, exp)
                if (md) {
                    setMarketData(md)
                    setUserTarget(Math.floor(md.median * 1.15))
                }
            }
        }
        loadProfile()
    }, [])

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages])

    const startNegotiation = async () => {
        if (!marketData || !profile) return
        setSending(true)

        let offer = marketData.median * 0.9 // standard
        if (scenario === 'lowball') offer = marketData.min * 0.8
        if (scenario === 'strong') offer = marketData.median

        const session = await createNegotiationSession({
            target_role: profile.target_role,
            industry: profile.industry,
            years_experience: profile.years_experience,
            market_min: marketData.min,
            market_max: marketData.max,
            market_median: marketData.median,
            initial_offer: offer,
            user_target: userTarget
        })

        setSessionId(session.id)
        setInitialOffer(offer)
        
        const res = await sendNegotiationMessage(
            session.id,
            "START_NEGOTIATION",
            [],
            {
                industry: profile.industry,
                targetRole: profile.target_role,
                budgetMin: marketData.min,
                budgetMax: marketData.max * 1.1,
                initialOffer: offer,
                isOpening: true
            }
        )

        if (res.error === 'RATE_LIMIT_EXCEEDED') {
            toast.error("Daily limit for negotiation simulator reached.", {
                description: "You've used all 6 negotiation messages for today.",
                duration: 5000,
            })
            setPageState('setup')
            setSending(false)
            return
        }
        
        const openingResponse = res.data || ""
        
        setMessages([{ role: 'manager', content: openingResponse }])
        console.log("First message set:", openingResponse)
        setPageState('negotiating')
        setSending(false)
    }

    const sendMessage = async () => {
        if (!input.trim() || sending || !marketData) return
        
        const userMsg = input
        setInput('')
        
        // Local Scoring (Instant feedback)
        const stage = messages.length === 1 ? 'anchor' : 'counter'
        const scoreResult = scoreUserMessage(userMsg, stage, marketData)
        setLiveScore(scoreResult.score)
        setLiveFeedback(scoreResult.feedback)

        const newHistory = [...messages, { role: 'user' as const, content: userMsg }]
        setMessages(newHistory)
        setSending(true)

        try {
            const res = await sendNegotiationMessage(
                sessionId,
                userMsg,
                messages,
                {
                    industry: profile.industry,
                    targetRole: profile.target_role,
                    budgetMin: marketData.min,
                    budgetMax: marketData.max * 1.1,
                    initialOffer: initialOffer
                }
            )

            if (res.error === 'RATE_LIMIT_EXCEEDED') {
                toast.error("You've used all 6 negotiation messages for today. Resets at midnight.", {
                    duration: 5000,
                })
                setSending(false)
                return
            }

            const managerResponse = res.data || ""
            setMessages([...newHistory, { role: 'manager', content: managerResponse }])
        } catch (e) {
            console.error(e)
            alert("Error sending message")
        }
        setSending(false)
    }

    const endSession = async () => {
        setPageState('analysing')
        
        function extractSalaryNumber(text: string): number | null {
            const patterns = [
                /₹?\s*(\d+(?:\.\d+)?)\s*(?:L|lakh|lakhs)/gi,
                /₹?\s*(\d+(?:\.\d+)?)\s*(?:Cr|crore|crores)/gi,
                /(\d{6,8})/g
            ]
            
            for (const pattern of patterns) {
                const matches = [...text.matchAll(pattern)]
                if (matches.length > 0) {
                    const lastMatch = matches[matches.length - 1]
                    let value = parseFloat(lastMatch[1].replace(/,/g, ''))
                    
                    if (text.toLowerCase().includes('l') && value < 1000) {
                        value = value * 100000
                    }
                    if (text.toLowerCase().includes('cr') && value < 100) {
                        value = value * 10000000
                    }
                    
                    if (value > 100000) return Math.round(value)
                }
            }
            return null
        }

        try {
            const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content || ""
            const lastManagerMsg = [...messages].reverse().find(m => m.role === 'manager')?.content || ""

            let finalNumber = extractSalaryNumber(lastUserMsg) || 
                              extractSalaryNumber(lastManagerMsg) || 
                              initialOffer

            const minRealistic = marketData!.min * 0.5
            const maxRealistic = marketData!.max * 2
            if (finalNumber < minRealistic || finalNumber > maxRealistic) {
                finalNumber = initialOffer
            }

            const rep = await analyseNegotiation(sessionId, {
                targetRole: profile.target_role,
                industry: profile.industry,
                marketMedian: marketData!.median,
                initialOffer: initialOffer,
                userTarget: userTarget,
                finalOutcome: finalNumber,
                messages: [
                    ...messages,
                    { role: 'manager', content: `[SYSTEM_NOTE: The candidate's final accepted offer was: ₹${formatSalary(finalNumber)}]` }
                ]
            })
            
            setReport({ ...rep, finalOutcome: finalNumber })
            setPageState('results')
        } catch (e) {
            console.error(e)
            alert('Failed to generate final report.')
            setPageState('setup')
        }
    }

    if (!profile || !marketData) return <div className="p-8 text-center text-slate-400">Loading market data...</div>

    // ── STATE 1: SETUP ──
    if (pageState === 'setup') {
        const scenarios = [
            { id: 'standard', title: 'Standard Offer', desc: 'Manager offers slightly below median. Most realistic.', color: 'border-blue-200 bg-blue-50' },
            { id: 'lowball', title: 'Lowball Offer', desc: 'Manager offers 20% below minimum. Tough pushback.', color: 'border-amber-200 bg-amber-50' },
            { id: 'strong', title: 'Strong Offer', desc: 'Manager offers at median. Practice negotiating up.', color: 'border-emerald-200 bg-emerald-50' }
        ] as const

        return (
            <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
                <div>
                    <h1 className="text-3xl font-black text-slate-900">Salary Negotiation Simulator</h1>
                    <p className="mt-2 text-slate-500">Practice negotiating with an AI hiring manager. Get coached on strategy, language, and confidence.</p>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-slate-800 mb-4">Market Range for {profile.target_role} in {profile.industry}</h2>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Minimum</p>
                            <p className="text-xl font-black text-slate-800 mt-1">{formatSalary(marketData.min)}</p>
                        </div>
                        <div className="rounded-xl bg-purple-50 border border-purple-200 p-4 ring-2 ring-purple-600/20">
                            <p className="text-xs font-bold text-purple-700 uppercase tracking-widest">Median</p>
                            <p className="text-2xl font-black text-purple-900 mt-0.5">{formatSalary(marketData.median)}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-4 border border-slate-100">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Maximum</p>
                            <p className="text-xl font-black text-slate-800 mt-1">{formatSalary(marketData.max)}</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="font-bold text-slate-800">What salary will you target?</h3>
                    <div className="rounded-2xl border border-purple-100 bg-white p-6 md:p-8 flex flex-col items-center">
                        <span className="text-4xl font-black text-purple-600 mb-6">{formatSalary(userTarget)}</span>
                        <input 
                            type="range" 
                            min={marketData.min} 
                            max={Math.floor(marketData.max * 1.3)} 
                            step={50000}
                            value={userTarget} 
                            onChange={(e) => setUserTarget(parseInt(e.target.value))}
                            className="w-full accent-purple-600"
                        />
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="font-bold text-slate-800">Choose your scenario</h3>
                    <div className="grid gap-4 md:grid-cols-3">
                        {scenarios.map(s => (
                            <div 
                                key={s.id} 
                                onClick={() => setScenario(s.id)}
                                className={`cursor-pointer rounded-2xl border-2 p-5 transition-all \${scenario === s.id ? s.color + ' ring-4 ring-opacity-30 ring-current' : 'border-slate-100 bg-white hover:border-slate-300'}`}
                            >
                                <h4 className="font-bold text-slate-800">{s.title}</h4>
                                <p className="mt-1 text-sm opacity-80">{s.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="pt-4 flex justify-between items-center">
                    <Link href="/dashboard/negotiate/history" className="text-sm font-bold text-slate-400 hover:text-slate-600 transition-colors">
                        View Past Sessions
                    </Link>
                    <button 
                        onClick={startNegotiation} 
                        disabled={sending}
                        className="rounded-xl bg-purple-600 px-6 py-3 font-bold text-white shadow-md hover:bg-purple-700 transition-all flex items-center gap-2"
                    >
                        {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Start Negotiation'}
                    </button>
                </div>
            </div>
        )
    }

    // ── STATE 2: NEGOTIATING ──
    if (pageState === 'negotiating') {
        const userExchangeCount = messages.filter(m => m.role === 'user').length
        const totalRows = Math.floor(messages.length / 2) // roughly exchanges

        return (
            <div className="max-w-[1400px] h-[calc(100vh-4rem)] mx-auto flex flex-col md:flex-row overflow-hidden border-t">
                {/* Left Side: Chat */}
                <div className="flex-1 flex flex-col border-r bg-white h-full relative">
                    <div className="p-4 border-b flex items-center justify-between bg-white z-10">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center">
                                <Bot className="h-5 w-5 text-slate-500" />
                            </div>
                            <div>
                                <h2 className="font-bold text-slate-800 tracking-tight">Hiring Manager</h2>
                                <p className="text-[10px] uppercase font-bold text-purple-700 tracking-widest">{profile.industry}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-bold text-slate-600">
                                Exchange {userExchangeCount} of 6
                            </span>
                        </div>
                    </div>
                    
                    {userExchangeCount === 5 && (
                        <div className="bg-amber-100 text-amber-800 px-4 py-2 text-xs font-bold flex justify-center items-center gap-2">
                            <AlertTriangle className="h-4 w-4" /> This is your final exchange — make it count and close the deal!
                        </div>
                    )}

                    <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 min-h-0">
                        {messages.map((m, i) => (
                          <div 
                            key={i} 
                            style={{
                              display: 'flex',
                              justifyContent: m.role === 'user' 
                                ? 'flex-end' : 'flex-start',
                              marginBottom: '16px'
                            }}
                          >
                            <div 
                              style={{
                                maxWidth: '70%',
                                padding: '12px 16px',
                                borderRadius: '12px',
                                backgroundColor: m.role === 'manager' 
                                  ? '#F1F5F9' : '#7C3AED',
                                color: m.role === 'manager' 
                                  ? '#1E293B' : '#FFFFFF',
                                fontSize: '14px',
                                lineHeight: '1.6'
                              }}
                            >
                              {m.content}
                            </div>
                          </div>
                        ))}
                        {sending && (
                            <div className="flex justify-start">
                                <div className="rounded-2xl bg-slate-100 px-5 py-3 rounded-tl-none flex items-center gap-1.5 h-[52px]">
                                    <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" />
                                    <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.15s' }} />
                                    <div className="h-2 w-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0.3s' }} />
                                </div>
                            </div>
                        )}
                        <div ref={chatEndRef} />
                    </div>

                    <div className="p-4 border-t bg-slate-50">
                        {userExchangeCount >= 6 ? (
                            <button onClick={endSession} className="w-full rounded-xl bg-emerald-600 px-4 py-4 font-bold text-white shadow-md hover:bg-emerald-500 transition-all flex justify-center items-center gap-2">
                                Finish & Get Coaching Report <ArrowRight className="h-5 w-5" />
                            </button>
                        ) : (
                            <div className="flex gap-2">
                                <textarea
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Type your response... (focus on your value)"
                                    className="flex-1 resize-none rounded-xl border border-slate-300 p-3 outline-none focus:border-purple-600 focus:ring-1 focus:ring-purple-600 h-20"
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
                                    }}
                                />
                                <div className="flex flex-col gap-2">
                                    <button 
                                        onClick={sendMessage} 
                                        disabled={sending || !input.trim()}
                                        className="rounded-xl flex-1 bg-purple-600 px-6 font-bold text-white transition-all hover:bg-purple-700 disabled:opacity-50"
                                    >
                                        Send
                                    </button>
                                    {totalRows > 1 && (
                                        <button onClick={endSession} className="text-[10px] font-bold text-slate-400 uppercase tracking-widest hover:text-slate-700">
                                            End Early
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Coaching Panel */}
                <div className="w-full md:w-[350px] lg:w-[400px] bg-slate-50 flex flex-col shadow-inner overflow-y-auto">
                    <div className="p-5 border-b bg-white flex items-center gap-2 text-purple-600">
                        <Zap className="h-5 w-5" />
                        <h3 className="font-bold">Live Coaching Panel</h3>
                    </div>

                    <div className="p-5 space-y-6 flex-1">
                        {/* Market Data Sticky */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 shadow-sm">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Your Goal</p>
                            <div className="flex items-center justify-between">
                                <span className="font-bold text-purple-600">Initial Ask:</span>
                                <span className="font-black text-lg">{formatSalary(userTarget)}</span>
                            </div>
                            <div className="pt-3 border-t flex justify-between text-xs font-semibold text-slate-500">
                                <span>Min: {formatSalary(marketData.min)}</span>
                                <span>Med: {formatSalary(marketData.median)}</span>
                            </div>
                        </div>

                        {/* Live Feedback Stream */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-bold uppercase tracking-widest text-slate-400 flex justify-between items-center">
                                Live Scoring
                                <span className={`text-sm font-black \${liveScore >= 70 ? 'text-emerald-500' : liveScore >= 40 ? 'text-amber-500' : 'text-red-500'}`}>
                                    {liveScore}/100
                                </span>
                            </h4>
                            
                            {liveFeedback.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm font-medium text-slate-400">
                                    Your live strategy feedback will appear here after you reply...
                                </div>
                            ) : (
                                <div className="space-y-2 flex flex-col-reverse">
                                    {liveFeedback.map((fb, i) => (
                                        <div key={i} className={`rounded-xl p-3 text-sm flex items-start gap-2 border \${fb.includes('Smart') || fb.includes('Excellent') ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-red-50 border-red-100 text-red-800'}`}>
                                            {fb.includes('Smart') || fb.includes('Excellent') ? <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-500" /> : <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-red-500" />}
                                            {fb}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Quick Tips */}
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                            <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-700 mb-2">
                                <HelpCircle className="h-3.5 w-3.5" /> Stage Tip
                            </h4>
                            <p className="text-sm font-medium text-amber-900 leading-relaxed">
                                {messages.length === 1 && "Always let the manager make the first offer to gauge their budget constraint."}
                                {messages.length === 2 && "Anchor 15-20% above your true target. Back it up with market standard data."}
                                {messages.length > 2 && messages.length < 5 && "Never accept the first counter. Always ask 'Is there any flexibility?'"}
                                {messages.length >= 5 && "If base salary is stuck, negotiate joining bonus, stock options, or WFH flexibility."}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        )
    }

    // ── STATE 3: ANALYSING ──
    if (pageState === 'analysing') {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center p-6 space-y-6">
                <div className="relative">
                    <div className="absolute -inset-4 rounded-full bg-purple-50 animate-ping" />
                    <div className="relative flex h-24 w-24 items-center justify-center rounded-2xl bg-purple-600 text-white shadow-xl">
                        <Award className="h-10 w-10 animate-pulse" />
                    </div>
                </div>
                <div className="text-center space-y-2">
                    <h2 className="text-2xl font-black text-slate-800">Analysing your strategy...</h2>
                    <p className="text-slate-500">Gemini 2.5 is generating your negotiation coaching report.</p>
                </div>
            </div>
        )
    }

    // ── STATE 4: RESULTS ──
    if (pageState === 'results' && report) {
        const diff = report.finalOutcome - initialOffer
        const percentVsMedian = Math.round(((report.finalOutcome - marketData.median) / marketData.median) * 100)

        return (
            <div className="max-w-4xl mx-auto p-6 md:p-8 space-y-8">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-black text-slate-900">Coaching Report</h1>
                        <p className="mt-1 text-slate-500">Your performance breakdown and strategy fixes.</p>
                    </div>
                    <button 
                        onClick={() => window.location.reload()} 
                        className="flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 font-bold text-slate-600 hover:bg-slate-200 transition-colors"
                    >
                        <RotateCcw className="h-4 w-4" /> Try Again
                    </button>
                </div>

                {/* Outcome Hero Card */}
                <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm text-center md:flex md:text-left md:items-center md:justify-between">
                    <div>
                        <p className="font-bold uppercase tracking-widest text-slate-400 text-sm mb-1">Final Agreed Salary</p>
                        <p className="text-5xl font-black text-slate-900">{formatSalary(report.finalOutcome)}</p>
                        <div className="mt-3 flex flex-wrap gap-2 justify-center md:justify-start">
                            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">+{formatSalary(diff)} from initial</span>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold \${percentVsMedian >= 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                {percentVsMedian >= 0 ? '+' : ''}{percentVsMedian}% vs Median
                            </span>
                        </div>
                    </div>
                    <div className="mt-6 md:mt-0 flex flex-col items-center md:items-end">
                        <div className={`flex h-20 w-20 items-center justify-center rounded-3xl border-4 shadow-inner \${
                            report.outcome_assessment === 'excellent' ? 'bg-emerald-100 border-emerald-300 text-emerald-600' :
                            report.outcome_assessment === 'good' ? 'bg-blue-100 border-blue-300 text-blue-600' :
                            report.outcome_assessment === 'fair' ? 'bg-amber-100 border-amber-300 text-amber-600' :
                            'bg-red-100 border-red-300 text-red-600'
                        }`}>
                            <TrendingUp className="h-8 w-8" />
                        </div>
                        <p className="mt-2 text-sm font-bold uppercase tracking-widest text-slate-400">{report.outcome_assessment} Outcome</p>
                    </div>
                </div>

                {/* Scores Grid */}
                <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
                    {[
                        { label: 'Overall', val: report.overall_score },
                        { label: 'Anchoring', val: report.anchoring_score },
                        { label: 'Confidence', val: report.confidence_score },
                        { label: 'Strategy', val: report.strategy_score },
                    ].map(s => (
                        <div key={s.label} className="rounded-2xl border border-slate-100 bg-slate-50 p-4 text-center">
                            <div className="relative flex justify-center items-center">
                                <svg className="h-16 w-16 -rotate-90" viewBox="0 0 36 36">
                                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#E2E8F0" strokeWidth="3" />
                                    <path d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="#7E22CE" strokeWidth="3" strokeDasharray={`\${s.val}, 100`} />
                                </svg>
                                <span className="absolute text-sm font-black text-slate-800">{s.val}</span>
                            </div>
                            <p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">{s.label}</p>
                        </div>
                    ))}
                </div>

                {/* Coach Summary */}
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6 flex gap-4">
                    <MessageSquare className="h-6 w-6 shrink-0 text-blue-500 mt-1" />
                    <div>
                        <h3 className="font-bold text-blue-900 mb-1">Coach's Summary</h3>
                        <p className="text-blue-800 leading-relaxed text-sm">{report.coach_summary}</p>
                    </div>
                </div>

                {/* Big Wins / Mistakes */}
                <div className="grid gap-6 md:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
                        <h3 className="font-bold text-emerald-800 flex items-center gap-2 mb-2"><CheckCircle2 className="h-4 w-4" /> Your Best Moment</h3>
                        <p className="text-sm text-slate-600 leading-relaxed font-medium italic">"{report.best_moment}"</p>
                    </div>
                    {report.worst_moment && (
                        <div className="rounded-2xl border border-red-200 bg-white p-5 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-red-500" />
                            <h3 className="font-bold text-red-800 flex items-center gap-2 mb-2"><AlertTriangle className="h-4 w-4" /> Biggest Mistake</h3>
                            <p className="text-sm text-slate-600 leading-relaxed font-medium italic">"{report.worst_moment}"</p>
                        </div>
                    )}
                </div>

                {/* Fixes */}
                {report.mistakes?.length > 0 && (
                    <div className="space-y-4">
                        <h3 className="text-xl font-black text-slate-900">How to Fix Your Mistakes</h3>
                        {report.mistakes.map((m: any, i: number) => (
                            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                                <div className="flex gap-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg font-medium">
                                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> 
                                    <span><strong className="font-bold">You did:</strong> {m.what_happened}</span>
                                </div>
                                <div className="pl-6 space-y-2">
                                    <p className="text-sm font-semibold text-slate-700">{m.better_approach}</p>
                                    <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 italic font-mono text-sm text-emerald-800">
                                        " {m.example_phrase} "
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        )
    }

    return null
}
