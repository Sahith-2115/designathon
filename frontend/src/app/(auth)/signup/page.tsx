'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { User, Mail, Lock, ArrowRight, Loader2, Chrome, Eye, EyeOff } from 'lucide-react'

const signupSchema = z
    .object({
        fullName: z.string().min(2, 'Full name must be at least 2 characters'),
        email: z.string().email('Please enter a valid email address'),
        password: z
            .string()
            .min(8, 'Password must be at least 8 characters')
            .regex(/[A-Z]/, 'Must contain an uppercase letter')
            .regex(/[0-9]/, 'Must contain a number'),
        confirmPassword: z.string(),
    })
    .refine((d) => d.password === d.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    })

type SignupValues = z.infer<typeof signupSchema>

export default function SignupPage() {
    const router = useRouter()
    const supabase = createClient()
    const [loading, setLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<SignupValues>({ resolver: zodResolver(signupSchema) })

    async function onSubmit(values: SignupValues) {
        setLoading(true)
        try {
            const { error } = await supabase.auth.signUp({
                email: values.email,
                password: values.password,
                options: {
                    data: { full_name: values.fullName },
                    emailRedirectTo: `${window.location.origin}/auth/callback`,
                },
            })
            if (error) throw error
            toast.success('Account created! Setting up your profile...')
            router.push('/onboarding')
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Sign-up failed. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    async function handleGoogleSignup() {
        setLoading(true)
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: { redirectTo: `${window.location.origin}/auth/callback` },
            })
            if (error) throw error
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Google sign-up failed.')
            setLoading(false)
        }
    }

    return (
        <Card className="border-[oklch(0.9_0.03_280)] shadow-xl shadow-[oklch(0.55_0.22_300/0.08)] backdrop-blur-sm">
            <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">
                    Create your account
                </CardTitle>
                <CardDescription className="text-[oklch(0.55_0.03_280)]">
                    Join thousands of women relaunching their careers
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                <Button
                    variant="outline"
                    className="w-full gap-2 border-[oklch(0.85_0.03_280)] py-5 text-sm font-medium text-[oklch(0.3_0.05_280)] hover:bg-[oklch(0.96_0.02_280)] hover:border-[oklch(0.7_0.1_300)]"
                    onClick={handleGoogleSignup}
                    disabled={loading}
                    type="button"
                >
                    <Chrome className="h-4 w-4" />
                    Continue with Google
                </Button>

                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-[oklch(0.9_0.02_280)]" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                        <span className="bg-white px-2 text-[oklch(0.65_0.03_280)]">or sign up with email</span>
                    </div>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                    {/* Full name */}
                    <div className="space-y-1.5">
                        <Label htmlFor="fullName" className="text-sm text-[oklch(0.35_0.05_280)]">Full name</Label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                            <Input
                                id="fullName"
                                placeholder="Jane Smith"
                                {...register('fullName')}
                                className="pl-9 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                            />
                        </div>
                        {errors.fullName && (
                            <p className="text-xs text-red-500">{errors.fullName.message}</p>
                        )}
                    </div>

                    {/* Email */}
                    <div className="space-y-1.5">
                        <Label htmlFor="email" className="text-sm text-[oklch(0.35_0.05_280)]">Email</Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                {...register('email')}
                                className="pl-9 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                            />
                        </div>
                        {errors.email && (
                            <p className="text-xs text-red-500">{errors.email.message}</p>
                        )}
                    </div>

                    {/* Password */}
                    <div className="space-y-1.5">
                        <Label htmlFor="password" className="text-sm text-[oklch(0.35_0.05_280)]">Password</Label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                            <Input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Min 8 chars, one uppercase, one number"
                                {...register('password')}
                                className="pl-9 pr-10 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.65_0.05_280)] hover:text-[oklch(0.55_0.22_300)] transition-colors"
                            >
                                {showPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="text-xs text-red-500">{errors.password.message}</p>
                        )}
                    </div>

                    {/* Confirm password */}
                    <div className="space-y-1.5">
                        <Label htmlFor="confirmPassword" className="text-sm text-[oklch(0.35_0.05_280)]">Confirm password</Label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                            <Input
                                id="confirmPassword"
                                type={showConfirmPassword ? 'text' : 'password'}
                                placeholder="••••••••"
                                {...register('confirmPassword')}
                                className="pl-9 pr-10 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.65_0.05_280)] hover:text-[oklch(0.55_0.22_300)] transition-colors"
                            >
                                {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </button>
                        </div>
                        {errors.confirmPassword && (
                            <p className="text-xs text-red-500">{errors.confirmPassword.message}</p>
                        )}
                    </div>

                    <Button
                        type="submit"
                        className="w-full gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] py-5 font-semibold text-white hover:opacity-90 hover:shadow-lg hover:shadow-[oklch(0.55_0.22_300/0.35)] transition-all duration-200"
                        disabled={loading}
                    >
                        {loading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <>Create account <ArrowRight className="h-4 w-4" /></>
                        )}
                    </Button>

                    <p className="text-center text-xs text-[oklch(0.6_0.03_280)]">
                        By signing up you agree to our{' '}
                        <span className="font-medium text-[oklch(0.5_0.12_300)]">Terms of Service</span> and{' '}
                        <span className="font-medium text-[oklch(0.5_0.12_300)]">Privacy Policy</span>
                    </p>
                </form>
            </CardContent>

            <CardFooter className="justify-center pt-0">
                <p className="text-sm text-[oklch(0.55_0.03_280)]">
                    Already have an account?{' '}
                    <Link
                        href="/login"
                        className="font-semibold text-[oklch(0.5_0.22_300)] hover:text-[oklch(0.45_0.25_260)] hover:underline"
                    >
                        Sign in
                    </Link>
                </p>
            </CardFooter>
        </Card>
    )
}
