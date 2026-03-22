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
import { 
    Loader2, Save, User, Edit2, X, 
    Calendar, Mail, ShieldAlert, LogOut,
    ArrowRight
} from 'lucide-react'
import { useRouter } from 'next/navigation'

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
    const [isEditing, setIsEditing] = useState(false)
    const router = useRouter()

    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
        reset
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

    const watchedValues = watch()
    const watchedName = watchedValues.full_name
    const initials = watchedName?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase() || 'U'

    function handleCancel() {
        reset()
        setIsEditing(false)
    }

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
                setIsEditing(false)
                router.refresh()
            }
        })
    }

    async function handleSignOut() {
        const supabase = createClient()
        await supabase.auth.signOut()
        toast.success('Signed out')
        router.push('/login')
        router.refresh()
    }

    const chartData = snapshots.map((s) => ({
        date: new Date(s.snapshot_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
        Readiness: s.overall_readiness ?? 0,
        Confidence: s.confidence_score ?? 0,
    }))

    // Completeness score
    const fields = [profile?.full_name, profile?.last_role, profile?.industry, profile?.target_role, profile?.work_preference, profile?.break_activities]
    const filledCount = fields.filter(Boolean).length
    const completeness = Math.round((filledCount / fields.length) * 100)

    return (
        <div className="min-h-screen p-6 md:p-8 space-y-8 max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">My Profile</h1>
                    <p className="mt-1 text-slate-500 font-medium">Manage your comeback profile and track your journey</p>
                </div>
                {!isEditing && (
                    <Button 
                        onClick={() => setIsEditing(true)}
                        className="bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-bold rounded-xl border-none shadow-none h-11 px-6 transition-all active:scale-95"
                    >
                        <Edit2 className="h-4 w-4 mr-2" />
                        Edit Profile
                    </Button>
                )}
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                {/* Left Column */}
                <div className="space-y-6">
                    {/* Avatar Card */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-8 text-center space-y-6">
                        <Avatar className="h-24 w-24 border-4 border-indigo-50 mx-auto shadow-xl">
                            <AvatarFallback className="bg-gradient-to-br from-indigo-600 to-blue-600 text-3xl font-black text-white">
                                {initials}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <h2 className="text-xl font-black text-slate-900">{profile?.full_name}</h2>
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{profile?.target_role}</p>
                        </div>
                        <div className="space-y-2">
                             <div className="flex justify-between text-xs font-bold font-sans">
                                <span className="text-slate-400 uppercase tracking-widest">Strength Score</span>
                                <span className="text-indigo-600">{completeness}%</span>
                             </div>
                             <Progress value={completeness} className="h-2.5 bg-indigo-50" />
                        </div>
                    </div>

                    {/* Account Section */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-8 space-y-6">
                        <h3 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em] border-b border-slate-50 pb-4">Account Details</h3>
                        <div className="space-y-4">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                                    <Mail className="h-5 w-5" />
                                </div>
                                <div className="overflow-hidden">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Email</p>
                                    <p className="text-sm font-bold text-slate-700 truncate">{userEmail}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                                    <Calendar className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Joined</p>
                                    <p className="text-sm font-bold text-slate-700">March 2026</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Quick Links */}
                    <div className="bg-indigo-600 rounded-[2.5rem] p-8 text-white space-y-6 shadow-xl shadow-indigo-100">
                        <div className="space-y-2">
                            <h3 className="text-lg font-black">Readiness Score</h3>
                            <p className="text-indigo-100 text-sm font-medium leading-relaxed">
                                Keep your skills and confidence data current for better job matches.
                            </p>
                        </div>
                        <Button 
                            variant="secondary"
                            className="w-full bg-white text-indigo-600 hover:bg-indigo-50 font-bold h-12 rounded-xl flex items-center justify-center gap-2"
                            onClick={() => router.push('/dashboard/skills')}
                        >
                             Retake Assessment
                             <ArrowRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                {/* Right Column */}
                <div className="lg:col-span-2 space-y-8">
                    {/* Form / Info Section */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-10">
                        {isEditing ? (
                            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                                <div className="flex items-center justify-between">
                                    <h2 className="text-xl font-black text-slate-900">Update Profile</h2>
                                    <Button variant="ghost" type="button" onClick={handleCancel} className="h-10 rounded-xl font-bold text-slate-500 hover:bg-slate-50">
                                        Cancel
                                    </Button>
                                </div>

                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Full Name</Label>
                                        <Input {...register('full_name')} className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold px-4" />
                                        {errors.full_name && <p className="text-xs text-red-500">{errors.full_name.message}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Last Role</Label>
                                        <Input {...register('last_role')} className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold px-4" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Industry</Label>
                                        <Select value={watch('industry')} onValueChange={(v) => setValue('industry', v)}>
                                            <SelectTrigger className="h-12 rounded-xl border-slate-100 bg-slate-50/50 font-bold px-4">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {INDUSTRIES.map(i => <SelectItem key={i} value={i}>{i}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Target Role</Label>
                                        <Input {...register('target_role')} className="h-12 rounded-xl border-slate-100 bg-slate-50/50 focus:bg-white transition-all font-bold px-4" />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Work Preference</Label>
                                    <div className="flex flex-wrap gap-2">
                                        {WORK_PREFS.map(p => (
                                            <button
                                                key={p} type="button"
                                                onClick={() => setValue('work_preference', p)}
                                                className={cn(
                                                    "px-5 py-2.5 rounded-xl text-xs font-bold border-2 transition-all",
                                                    watch('work_preference') === p 
                                                        ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-100"
                                                        : "bg-slate-50 border-slate-50 text-slate-500 hover:border-slate-200"
                                                )}
                                            >
                                                {p}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1 block pl-1">Break Activities</Label>
                                    <Textarea {...register('break_activities')} rows={4} className="rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white font-medium text-sm leading-relaxed p-4" />
                                </div>

                                <Button 
                                    type="submit" 
                                    disabled={isPending}
                                    className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-lg rounded-2xl shadow-2xl shadow-indigo-100 transition-all active:scale-[0.98]"
                                >
                                    {isPending ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Save className="h-5 w-5 mr-2" />}
                                    Save Changes
                                </Button>
                            </form>
                        ) : (
                            <div className="space-y-12 animate-fade-in">
                                <h2 className="text-xl font-black text-slate-900 border-b border-slate-50 pb-6">Career Information</h2>
                                <div className="grid md:grid-cols-2 gap-x-12 gap-y-10">
                                    <ReadOnlyField label="Last Role" value={profile?.last_role} />
                                    <ReadOnlyField label="Industry" value={profile?.industry} />
                                    <ReadOnlyField label="Experience" value={profile?.years_experience} />
                                    <ReadOnlyField label="Break Duration" value={profile?.break_duration} />
                                    <ReadOnlyField label="Target Role" value={profile?.target_role} />
                                    <ReadOnlyField label="Preference" value={profile?.work_preference} />
                                </div>
                                <div className="space-y-4 pt-8 border-t border-slate-50">
                                     <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] pl-1">Break Activities Summary</p>
                                     <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                                         <p className="text-slate-600 font-medium leading-relaxed italic text-sm">
                                            "{profile?.break_activities || "No activities listed yet. Complete your profile to highlight your growth during the break."}"
                                         </p>
                                     </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Chart Card */}
                    {chartData.length > 0 && (
                        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm p-10 space-y-8">
                            <div className="flex justify-between items-center">
                                <h3 className="text-xl font-black text-slate-900">Progress Trajectory</h3>
                                <div className="flex gap-4">
                                     <div className="flex items-center gap-2">
                                         <div className="w-3 h-3 rounded-full bg-indigo-600" />
                                         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Readiness</span>
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                         <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Confidence</span>
                                     </div>
                                </div>
                            </div>
                            <div className="h-[250px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <LineChart data={chartData}>
                                        <CartesianGrid stroke="#f8fafc" vertical={false} />
                                        <XAxis 
                                            dataKey="date" 
                                            axisLine={false} 
                                            tickLine={false} 
                                            tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} 
                                            dy={10}
                                        />
                                        <YAxis 
                                            axisLine={false} 
                                            tickLine={false} 
                                            tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }} 
                                            domain={[0, 100]}
                                        />
                                        <Tooltip 
                                            contentStyle={{ 
                                                borderRadius: '20px', 
                                                border: 'none', 
                                                boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.1)',
                                                fontWeight: 700,
                                                fontSize: '12px'
                                            }} 
                                        />
                                        <Line type="monotone" dataKey="Readiness" stroke="#6366f1" strokeWidth={4} dot={false} />
                                        <Line type="monotone" dataKey="Confidence" stroke="#10b981" strokeWidth={4} dot={false} strokeDasharray="8 8" />
                                    </LineChart>
                                </ResponsiveContainer>
                            </div>
                        </div>
                    )}

                    {/* Danger Zone */}
                    <div className="bg-red-50/30 rounded-[2.5rem] border border-red-100 p-10 space-y-6">
                        <div className="flex items-center gap-4 text-red-600">
                            <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm border border-red-100">
                                <ShieldAlert className="h-6 w-6" />
                            </div>
                            <div>
                                <h3 className="text-lg font-black tracking-tight">Danger Zone</h3>
                                <p className="text-sm font-medium text-red-500/80">Manage your account permanence</p>
                            </div>
                        </div>
                        <Button 
                            onClick={handleSignOut}
                            variant="destructive"
                            className="bg-red-600 hover:bg-red-700 text-white font-bold h-12 px-8 rounded-xl flex items-center gap-2 transition-all active:scale-95"
                        >
                            <LogOut className="h-4 w-4" />
                            Sign Out of Platform
                        </Button>
                    </div>
                </div>
            </div>

        </div>
    )
}

function ReadOnlyField({ label, value }: { label: string, value: any }) {
    return (
        <div className="space-y-1.5 pl-1">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</p>
            <p className="text-base font-bold text-slate-700">{value || "—"}</p>
        </div>
    )
}
