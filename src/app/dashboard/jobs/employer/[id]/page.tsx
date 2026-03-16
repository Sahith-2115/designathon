import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { CheckCircle2, Building2, MapPin, Globe, Users, TrendingUp } from 'lucide-react'
import Link from 'next/link'
import { JobMatchCard } from '@/components/jobs/job-match-card'

export default async function EmployerPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()

    const { data: employer } = await supabase
        .from('employers')
        .select(`
            *,
            jobs (*)
        `)
        .eq('id', id)
        .single()

    if (!employer) {
        return <div className="p-8 text-center text-slate-500">Employer not found.</div>
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            {/* Header Profile */}
            <div className="flex items-start gap-6 bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                <div className="w-24 h-24 rounded-xl bg-slate-100 flex items-center justify-center flex-shrink-0 border border-slate-200">
                    <Building2 className="w-10 h-10 text-slate-400" />
                </div>

                <div className="flex-grow space-y-4">
                    <div className="flex justify-between items-start">
                        <div>
                            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">{employer.name}</h1>
                            <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
                                <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" /> Global / Remote</span>
                                <span className="flex items-center gap-1.5"><Users className="w-4 h-4" /> 10k+ Employees</span>
                                <span className="flex items-center gap-1.5"><Globe className="w-4 h-4" /> {employer.name.toLowerCase().replace(/\s+/g, '')}.com</span>
                            </div>
                        </div>

                        <div className="text-right">
                            <div className="inline-flex flex-col items-center justify-center w-20 h-20 rounded-full bg-[var(--color-secondary)]/10 text-[var(--color-secondary)] border-4 border-[var(--color-secondary)]">
                                <span className="text-2xl font-bold leading-none">{employer.returner_friendliness}</span>
                                <span className="text-[10px] font-bold uppercase mt-0.5">Score</span>
                            </div>
                        </div>
                    </div>

                    <p className="text-slate-600 leading-relaxed text-sm">
                        {employer.description || `${employer.name} is committed to building inclusive teams and supporting professionals returning to the workforce through structured programs and high flexibility.`}
                    </p>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-6">
                <Card className="shadow-sm border-slate-200">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-[var(--color-primary)]" />
                            Diversity & Inclusion
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <div className="flex justify-between text-sm font-medium mb-1.5">
                                <span>DEI Score</span>
                                <span>{employer.dei_score}/100</span>
                            </div>
                            <Progress value={employer.dei_score} className="h-2 bg-slate-100" indicatorClassName="bg-[var(--color-primary)]" />
                        </div>

                        <div className="space-y-3 pt-2">
                            <h4 className="text-sm font-semibold text-slate-900 border-b pb-2">Returner Highlights</h4>

                            {employer.has_returnship_program && (
                                <div className="flex gap-3 items-start">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">Dedicated Returnship Program</p>
                                        <p className="text-xs text-slate-500 mt-0.5">Offers structured 16-week supported onboarding cohorts for career bounce-backs.</p>
                                    </div>
                                </div>
                            )}

                            {employer.mentorship_available && (
                                <div className="flex gap-3 items-start">
                                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">1:1 Mentorship System</p>
                                        <p className="text-xs text-slate-500 mt-0.5">Pairs returners with internal senior sponsors to navigate company culture.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <Card className="shadow-sm border-slate-200">
                    <CardHeader className="pb-4">
                        <CardTitle className="text-lg flex items-center gap-2">
                            <TrendingUp className="w-5 h-5 text-[var(--color-secondary)]" />
                            Flexibility & Benefits
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">

                        <div className="space-y-4 pt-2">
                            {employer.flexible_policy && (
                                <div className="flex gap-3 items-start">
                                    <CheckCircle2 className="w-5 h-5 text-[var(--color-secondary)] flex-shrink-0" />
                                    <div>
                                        <p className="text-sm font-medium text-slate-900">Highly Flexible Hours</p>
                                        <p className="text-xs text-slate-500 mt-0.5">Core hours between 10am-3pm, complete ownership over remaining schedule and location.</p>
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-3 items-start">
                                <CheckCircle2 className="w-5 h-5 text-[var(--color-secondary)] flex-shrink-0" />
                                <div>
                                    <p className="text-sm font-medium text-slate-900">Generous Parental Leave</p>
                                    <p className="text-xs text-slate-500 mt-0.5">{employer.parental_leave_weeks} weeks of fully paid leave with structured phased return options.</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Open Roles View */}
            <div className="pt-6">
                <h2 className="text-2xl font-bold text-slate-900 mb-6 border-b pb-4">Open Roles matching your profile</h2>
                <div className="space-y-4">
                    {employer.jobs?.map((job: any) => (
                        <Card key={job.id} className="p-5 flex items-center justify-between hover:shadow-sm border-slate-200 transition-all group cursor-pointer">
                            <div>
                                <h3 className="font-bold text-slate-900 group-hover:text-[var(--color-primary)] transition-colors">{job.title}</h3>
                                <div className="flex gap-3 mt-2 text-xs text-slate-500">
                                    <span>{job.location}</span>
                                    <span>•</span>
                                    <span>{job.work_mode}</span>
                                    <span>•</span>
                                    <span>{job.experience_level}</span>
                                </div>
                            </div>
                            <Link href={`/dashboard/jobs`} className="text-sm font-medium text-[var(--color-primary)] px-4 py-2 bg-[var(--color-primary)]/10 rounded-lg hover:bg-[var(--color-primary)]/20 transition-colors">
                                Apply
                            </Link>
                        </Card>
                    ))}
                    {(!employer.jobs || employer.jobs.length === 0) && (
                        <p className="text-slate-500 text-sm italic">No open roles currently posted.</p>
                    )}
                </div>
            </div>
        </div>
    )
}
