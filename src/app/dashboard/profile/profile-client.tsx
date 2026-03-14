'use client'

import { useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { Loader2, Save, User } from 'lucide-react'

const profileSchema = z.object({
    full_name: z.string().min(2, 'Name required'),
    last_role: z.string().optional(),
    industry: z.string().optional(),
    target_role: z.string().optional(),
    work_preference: z.string().optional(),
    break_activities: z.string().optional(),
})

type ProfileValues = z.infer<typeof profileSchema>

const INDUSTRIES = ['Technology', 'Finance', 'Healthcare', 'Marketing', 'Education', 'Consulting', 'Operations', 'Legal', 'Other']
const WORK_PREFS = ['Full-time', 'Hybrid', 'Remote', 'Part-time / Returnship']

interface Profile {
    id: string
    full_name?: string
    last_role?: string
    industry?: string
    years_experience?: string
    target_role?: string
    work_preference?: string
    break_duration?: string
    break_activities?: string
    onboarding_complete?: boolean
}

interface ProgressSnapshot {
    id: string
    snapshot_date: string
    overall_readiness?: number
    skills_score?: number
    confidence_score?: number
    roadmap_completion?: number
}

interface ProfileClientProps {
    profile: Profile | null
    userEmail: string
    snapshots: ProgressSnapshot[]
}

export function ProfileClient({ profile, userEmail, snapshots }: ProfileClientProps) {
    const [isPending, startTransition] = useTransition()

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm<ProfileValues>({
        resolver: zodResolver(profileSchema),
        defaultValues: {
            full_name: profile?.full_name ?? '',
            last_role: profile?.last_role ?? '',
            industry: profile?.industry ?? '',
            target_role: profile?.target_role ?? '',
            work_preference: profile?.work_preference ?? '',
            break_activities: profile?.break_activities ?? '',
        },
    })

    const watchedName = watch('full_name')
    const initials = watchedName?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'

    function onSubmit(values: ProfileValues) {
        startTransition(async () => {
            const supabase = createClient()
            const { error } = await supabase
                .from('profiles')
                .update({ ...values, updated_at: new Date().toISOString() })
                .eq('id', profile!.id)

            if (error) {
                toast.error(error.message)
            } else {
                toast.success('Profile saved!')
            }
        })
    }

    const chartData = snapshots.map((s) => ({
        date: new Date(s.snapshot_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        Readiness: s.overall_readiness ?? 0,
        Skills: s.skills_score ?? 0,
        Confidence: s.confidence_score ?? 0,
    }))

    // Completeness score
    const fields = [profile?.full_name, profile?.last_role, profile?.industry, profile?.target_role, profile?.work_preference, profile?.break_activities]
    const filledCount = fields.filter(Boolean).length
    const completeness = Math.round((filledCount / fields.length) * 100)

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">My Profile</h1>
                <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">Manage your comeback profile and track your journey</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {/* Left: avatar + completeness */}
                <div className="space-y-4">
                    <div className="flex flex-col items-center gap-4 rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6 text-center">
                        <Avatar className="h-20 w-20 border-4 border-[oklch(0.88_0.08_300)] shadow-lg">
                            <AvatarFallback className="bg-gradient-to-br from-[oklch(0.75_0.15_300)] to-[oklch(0.65_0.2_260)] text-2xl font-bold text-white">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-bold text-[oklch(0.25_0.05_280)]">{watchedName || 'Your Name'}</p>
                            <p className="text-xs text-[oklch(0.6_0.03_280)]">{userEmail}</p>
                        </div>
                        <div className="w-full">
                            <div className="mb-1 flex justify-between text-xs">
                                <span className="text-[oklch(0.55_0.03_280)]">Profile completeness</span>
                                <span className="font-bold text-[oklch(0.45_0.18_300)]">{completeness}%</span>
                            </div>
                            <Progress value={completeness} className="h-2" />
                        </div>
                    </div>

                    {/* Quick stats */}
                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5">
                        <h3 className="mb-3 text-sm font-semibold text-[oklch(0.35_0.05_280)]">Career Snapshot</h3>
                        <div className="space-y-2 text-xs text-[oklch(0.55_0.03_280)]">
                            {profile?.last_role && <div className="flex justify-between"><span>Last role</span><span className="font-medium text-[oklch(0.35_0.05_280)]">{profile.last_role}</span></div>}
                            {profile?.industry && <div className="flex justify-between"><span>Industry</span><span className="font-medium text-[oklch(0.35_0.05_280)]">{profile.industry}</span></div>}
                            {profile?.years_experience && <div className="flex justify-between"><span>Experience</span><span className="font-medium text-[oklch(0.35_0.05_280)]">{profile.years_experience}</span></div>}
                            {profile?.break_duration && <div className="flex justify-between"><span>Break length</span><span className="font-medium text-[oklch(0.35_0.05_280)]">{profile.break_duration}</span></div>}
                            {profile?.target_role && <div className="flex justify-between"><span>Target role</span><span className="font-medium text-[oklch(0.35_0.05_280)] max-w-[120px] truncate text-right">{profile.target_role}</span></div>}
                        </div>
                    </div>
                </div>

                {/* Right: edit form + chart */}
                <div className="space-y-6 lg:col-span-2">
                    {/* Edit form */}
                    <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6">
                        <h2 className="mb-5 text-base font-semibold text-[oklch(0.3_0.05_280)]">Edit Profile</h2>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Full name</Label>
                                    <Input {...register('full_name')} className="border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]" />
                                    {errors.full_name && <p className="text-xs text-red-500">{errors.full_name.message}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Last job title</Label>
                                    <Input {...register('last_role')} placeholder="e.g. Senior Product Manager" className="border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]" />
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Industry</Label>
                                    <Select defaultValue={profile?.industry} onValueChange={(v) => setValue('industry', v)}>
                                        <SelectTrigger className="border-[oklch(0.88_0.03_280)]"><SelectValue placeholder="Select" /></SelectTrigger>
                                        <SelectContent>{INDUSTRIES.map((i) => <SelectItem key={i} value={i}>{i}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Target role</Label>
                                    <Input {...register('target_role')} placeholder="e.g. Head of Marketing" className="border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]" />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Work preference</Label>
                                    <div className="flex flex-wrap gap-2">
                                        {WORK_PREFS.map((p) => (
                                            <button
                                                key={p} type="button"
                                                onClick={() => setValue('work_preference', p)}
                                                className={cn(
                                                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all',
                                                    watch('work_preference') === p
                                                        ? 'border-[oklch(0.55_0.22_300)] bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-white'
                                                        : 'border-[oklch(0.88_0.03_280)] text-[oklch(0.5_0.05_280)] hover:border-[oklch(0.7_0.1_300)]'
                                                )}
                                            >{p}</button>
                                        ))}
                                    </div>
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label className="text-sm text-[oklch(0.45_0.05_280)]">Break activities summary</Label>
                                    <Textarea
                                        {...register('break_activities')}
                                        rows={3}
                                        className="resize-none border-[oklch(0.88_0.03_280)] text-sm focus-visible:ring-[oklch(0.55_0.22_300)]"
                                    />
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <Button
                                    type="submit"
                                    disabled={isPending}
                                    className="gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] font-semibold text-white hover:opacity-90"
                                >
                                    {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                                    Save Changes
                                </Button>
                            </div>
                        </form>
                    </div>

                    {/* Progress chart */}
                    {chartData.length > 0 ? (
                        <div className="rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-6">
                            <h2 className="mb-4 text-base font-semibold text-[oklch(0.3_0.05_280)]">Progress Over Time</h2>
                            <ResponsiveContainer width="100%" height={200}>
                                <LineChart data={chartData}>
                                    <CartesianGrid stroke="oklch(0.95 0.01 280)" strokeDasharray="4 4" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: 'oklch(0.6 0.03 280)' }} />
                                    <YAxis tick={{ fontSize: 10, fill: 'oklch(0.6 0.03 280)' }} domain={[0, 100]} />
                                    <Tooltip contentStyle={{ border: '1px solid oklch(0.9 0.02 280)', borderRadius: '8px', fontSize: 12 }} />
                                    <Line dataKey="Readiness" stroke="oklch(0.55 0.22 300)" strokeWidth={2} dot={{ r: 3 }} />
                                    <Line dataKey="Skills" stroke="oklch(0.5 0.18 260)" strokeWidth={2} dot={{ r: 3 }} />
                                    <Line dataKey="Confidence" stroke="oklch(0.5 0.18 160)" strokeWidth={2} dot={{ r: 3 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="rounded-2xl border border-dashed border-[oklch(0.88_0.03_280)] p-8 text-center">
                            <User className="mx-auto mb-2 h-8 w-8 text-[oklch(0.75_0.03_280)]" />
                            <p className="text-sm text-[oklch(0.6_0.03_280)]">Progress snapshots will appear here as you track your journey</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
