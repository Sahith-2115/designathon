'use client'

import { useState } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Sparkles, MapPin, Building2, Briefcase, GraduationCap, Clock, CheckCircle2, ChevronDown, ChevronUp, BookmarkPlus, Heart } from 'lucide-react'
import { generateMatchExplanation, updateApplicationStatus, saveJob } from '@/app/actions/jobs'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface JobMatchCardProps {
    applicationId: string
    job: any
    matchScore: number
    skillScore?: number
    employerScore?: number
    modeMatch?: number
    status: string
    userId: string
}

export function JobMatchCard({
    applicationId,
    job,
    matchScore,
    skillScore = 0,
    employerScore = 0,
    modeMatch = 0,
    status,
    userId
}: JobMatchCardProps) {
    const [isExpanded, setIsExpanded] = useState(false)
    const [explanation, setExplanation] = useState<string | null>(null)
    const [isExplaining, setIsExplaining] = useState(false)
    const [currentStatus, setCurrentStatus] = useState(status)
    const [isSaving, setIsSaving] = useState(false)

    // Calculate generic color based on score
    const getScoreColor = (score: number) => {
        if (score >= 55) return 'text-emerald-700 border-emerald-500 bg-emerald-50'
        if (score >= 40) return 'text-amber-700 border-amber-500 bg-amber-50'
        return 'text-slate-500 border-slate-300 bg-slate-50'
    }

    const handleExplain = async () => {
        setIsExpanded(true)
        if (explanation || isExplaining) return

        setIsExplaining(true)
        try {
            const res = await generateMatchExplanation(job.id, userId)
            if (res.success) {
                setExplanation(res.explanation || null)
            } else {
                toast.error(res.error || 'Failed to generate explanation')
            }
        } catch (e: any) {
            toast.error('Failed to load AI matcher.')
        } finally {
            setIsExplaining(false)
        }
    }

    const handleApply = async () => {
        try {
            const res = await updateApplicationStatus(applicationId, 'applied')
            if (res.success) {
                setCurrentStatus('applied')
                toast.success('Successfully applied to job!')
                // In a real app we would open a modal with the apply link here.
            } else {
                toast.error(res.error)
            }
        } catch (e) {
            toast.error('Action failed')
        }
    }

    const handleSave = async (e: React.MouseEvent) => {
        e.stopPropagation()
        setIsSaving(true)
        try {
            // Note: If this is purely a search result, applicationId might be empty ('').
            // We'll use saveJob which creates a new application row.
            const res = await saveJob(job.id)
            if (res.success) {
                toast.success('Job saved to your dashboard')
                setCurrentStatus('saved')
            } else {
                toast.error(res.error || 'Failed to save')
            }
        } catch (e) {
            toast.error("An error occurred")
        } finally {
            setIsSaving(false)
        }
    }

    const employer = Array.isArray(job.employers) ? job.employers[0] : job.employers

    return (
        <Card className="overflow-hidden hover:shadow-md transition-shadow duration-300 bg-white/50 backdrop-blur-sm border-slate-200">
            <CardContent className="p-0">
                {/* Main Preview */}
                <div
                    className="p-6 cursor-pointer"
                    onClick={() => setIsExpanded(!isExpanded)}
                >
                    <div className="flex items-start gap-4">
                        {/* Score Circle */}
                        <div className={cn(
                            "flex-shrink-0 w-16 h-16 rounded-full border-4 flex flex-col items-center justify-center font-bold",
                            getScoreColor(matchScore)
                        )}>
                            <span className="text-xl leading-none">{Math.round(matchScore)}%</span>
                            <span className="text-[10px] uppercase font-semibold opacity-70 leading-tight">Match</span>
                        </div>

                        {/* Core Info */}
                        <div className="flex-grow space-y-1">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 leading-tight">{job.title}</h3>
                                    <Link href={`/dashboard/jobs/employer/${employer?.id}`} onClick={(e) => e.stopPropagation()}>
                                        <p className="text-sm font-medium text-slate-600 hover:text-[var(--color-primary)] transition-colors inline-flex items-center gap-1 mt-0.5">
                                            <Building2 className="w-3.5 h-3.5" />
                                            {employer?.name || 'Company Name'}
                                        </p>
                                    </Link>
                                </div>
                                <div className="flex items-center gap-2">
                                    {job.returnship_friendly && (
                                        <Badge variant="secondary" className="bg-[var(--color-secondary)]/10 text-[var(--color-secondary)] border-[var(--color-secondary)]/20 shadow-none">
                                            Returnship Friendly
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-1">
                                <span className="flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5" /> {job.location || 'Remote'}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Briefcase className="w-3.5 h-3.5" /> {job.work_mode}
                                </span>
                                <span className="flex items-center gap-1">
                                    <GraduationCap className="w-3.5 h-3.5" /> {job.experience_level}
                                </span>
                            </div>

                            <div className="flex items-center gap-2 mt-3 pt-2">
                                <span className="text-[10px] font-semibold text-slate-400 tracking-wider uppercase">Score Breakdown:</span>
                                <Badge variant="outline" className="text-xs font-normal border-slate-200 bg-slate-50 text-slate-600 shadow-none">Skills {Math.round(skillScore)}%</Badge>
                                <Badge variant="outline" className="text-xs font-normal border-slate-200 bg-slate-50 text-slate-600 shadow-none">Employer {Math.round(employerScore)}%</Badge>
                                <Badge variant="outline" className="text-xs font-normal border-slate-200 bg-slate-50 text-slate-600 shadow-none">Flexibility {Math.round(modeMatch)}%</Badge>
                            </div>
                        </div>

                        {/* Top Right Actions */}
                        <div className="flex flex-col items-end gap-2 flex-shrink-0">
                            {currentStatus === 'applied' ? (
                                <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100">
                                    <CheckCircle2 className="w-3 h-3 mr-1" /> Applied
                                </Badge>
                            ) : (
                                <div className="flex items-center p-1 bg-slate-100/50 rounded-full">
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className={cn("w-8 h-8 rounded-full", currentStatus === 'saved' ? "text-[var(--color-primary)] bg-[var(--color-primary)]/10" : "text-slate-400 hover:text-slate-600")}
                                        onClick={handleSave}
                                        disabled={isSaving || currentStatus === 'saved'}
                                    >
                                        <Heart className={cn("w-4 h-4", currentStatus === 'saved' && "fill-current")} />
                                    </Button>
                                    <Button
                                        onClick={(e) => {
                                            e.stopPropagation()
                                            handleApply()
                                        }}
                                        className="h-8 rounded-full px-4 ml-1 text-xs"
                                    >
                                        Apply
                                    </Button>
                                </div>
                            )}

                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-slate-400 hover:text-slate-600 h-6 px-2 mt-auto text-[10px] uppercase font-bold tracking-wider"
                            >
                                {isExpanded ? 'Less' : 'Details'}
                                {isExpanded ? <ChevronUp className="w-3 h-3 ml-1" /> : <ChevronDown className="w-3 h-3 ml-1" />}
                            </Button>
                        </div>
                    </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                    <div className="px-6 pb-6 pt-2 border-t border-slate-100 bg-slate-50/50">
                        {/* AI Match Explanation */}
                        <div className="rounded-xl border border-[var(--color-primary)]/20 bg-[var(--color-primary)]/5 p-4 mb-6 shadow-sm relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-[var(--color-primary)]"></div>
                            <div className="flex items-center gap-2 mb-2">
                                <Sparkles className="w-4 h-4 text-[var(--color-primary)]" />
                                <h4 className="text-sm font-semibold text-[var(--color-primary)]">Why this matches you</h4>
                            </div>

                            {isExplaining ? (
                                <div className="space-y-2 animate-pulse">
                                    <div className="h-3 bg-[var(--color-primary)]/20 rounded w-full"></div>
                                    <div className="h-3 bg-[var(--color-primary)]/20 rounded w-5/6"></div>
                                </div>
                            ) : explanation ? (
                                <p className="text-sm text-slate-700 leading-relaxed">{explanation}</p>
                            ) : (
                                <Button
                                    variant="link"
                                    className="p-0 h-auto text-[var(--color-primary)] text-sm font-medium"
                                    onClick={(e) => {
                                        e.stopPropagation()
                                        handleExplain()
                                    }}
                                >
                                    Generate AI Explanation
                                </Button>
                            )}
                        </div>

                        <div className="grid grid-cols-3 gap-8">
                            {/* Left Col: Job Info */}
                            <div className="col-span-2 space-y-6">
                                <div>
                                    <h4 className="text-sm font-semibold text-slate-900 mb-2">About the Role</h4>
                                    <div className="text-sm text-slate-600 leading-relaxed space-y-2">
                                        <p>{job.description}</p>
                                    </div>
                                </div>

                                {job.requirements && (
                                    <div>
                                        <h4 className="text-sm font-semibold text-slate-900 mb-2">Requirements</h4>
                                        <ul className="text-sm text-slate-600 list-disc list-inside space-y-1">
                                            {/* Simulate Array since schema defines it as jsonb/text */}
                                            {typeof job.requirements === 'string'
                                                ? job.requirements.split('\n').map((r: string, i: number) => <li key={i}>{r.replace(/^-/, '').trim()}</li>)
                                                : Array.isArray(job.requirements)
                                                    ? job.requirements.map((r: any, i: number) => <li key={i}>{r}</li>)
                                                    : <li>Refer to full listing</li>
                                            }
                                        </ul>
                                    </div>
                                )}
                            </div>

                            {/* Right Col: Employer Stats */}
                            <div className="col-span-1 border-l border-slate-200 pl-8 space-y-6">
                                <div>
                                    <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5 mb-3">
                                        <Building2 className="w-4 h-4 text-slate-400" />
                                        Employer Profile
                                    </h4>

                                    <div className="space-y-3">
                                        <div>
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="text-slate-500">Returner Friendly</span>
                                                <span className="font-medium text-[var(--color-secondary)]">{employer?.returner_friendliness}/100</span>
                                            </div>
                                            <Progress value={employer?.returner_friendliness} className="h-1.5 bg-slate-100" indicatorClassName="bg-[var(--color-secondary)]" />
                                        </div>

                                        {employer?.dei_score && (
                                            <div>
                                                <div className="flex justify-between text-xs mb-1">
                                                    <span className="text-slate-500">DEI Score</span>
                                                    <span className="font-medium text-[var(--color-primary)]">{employer.dei_score}/100</span>
                                                </div>
                                                <Progress value={employer.dei_score} className="h-1.5 bg-slate-100" indicatorClassName="bg-[var(--color-primary)]" />
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-3 text-xs text-slate-600 font-medium">
                                    {employer?.flexible_policy && (
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                                            Flexible Work Policies
                                        </div>
                                    )}
                                    {employer?.parental_leave_weeks > 0 && (
                                        <div className="flex items-center gap-2">
                                            <div className="w-1.5 h-1.5 rounded-full bg-[var(--color-secondary)]"></div>
                                            {employer.parental_leave_weeks} Weeks Parental Leave
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href={`/dashboard/jobs/employer/${employer?.id}`}
                                    className="inline-flex items-center justify-center w-full mt-2 py-2 text-xs font-semibold text-[var(--color-primary)] bg-[var(--color-primary)]/5 hover:bg-[var(--color-primary)]/10 rounded-md transition-colors"
                                >
                                    View Full Profile
                                </Link>
                            </div>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    )
}
