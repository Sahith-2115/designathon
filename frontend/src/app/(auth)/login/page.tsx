'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Mail, Lock, Chrome, Sparkles, ArrowRight, Loader2, Eye, EyeOff } from 'lucide-react'

export default function LoginPage() {
    const router = useRouter()
    const supabase = createClient()

    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [magicEmail, setMagicEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [magicSent, setMagicSent] = useState(false)
    const [showPassword, setShowPassword] = useState(false)

    async function handlePasswordLogin(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        try {
            const { error } = await supabase.auth.signInWithPassword({ email, password })
            if (error) throw error
            router.push('/dashboard')
            router.refresh()
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Sign-in failed. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    async function handleGoogleLogin() {
        setLoading(true)
        try {
            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: `${window.location.origin}/auth/callback`,
                },
            })
            if (error) throw error
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Google sign-in failed.')
            setLoading(false)
        }
    }

    async function handleMagicLink(e: React.FormEvent) {
        e.preventDefault()
        setLoading(true)
        try {
            const { error } = await supabase.auth.signInWithOtp({
                email: magicEmail,
                options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
            })
            if (error) throw error
            setMagicSent(true)
            toast.success('Magic link sent! Check your inbox.')
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Could not send magic link.')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Card className="border-[oklch(0.9_0.03_280)] shadow-xl shadow-[oklch(0.55_0.22_300/0.08)] backdrop-blur-sm">
            <CardHeader className="space-y-1 pb-4">
                <CardTitle className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">
                    Welcome back
                </CardTitle>
                <CardDescription className="text-[oklch(0.55_0.03_280)]">
                    Sign in to continue your career comeback journey
                </CardDescription>
            </CardHeader>

            <CardContent>
                {/* Google OAuth */}
                <Button
                    variant="outline"
                    className="mb-4 w-full gap-2 border-[oklch(0.85_0.03_280)] py-5 text-sm font-medium text-[oklch(0.3_0.05_280)] hover:bg-[oklch(0.96_0.02_280)] hover:border-[oklch(0.7_0.1_300)]"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                >
                    <Chrome className="h-4 w-4" />
                    Continue with Google
                </Button>

                <div className="relative mb-4">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-[oklch(0.9_0.02_280)]" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                        <span className="bg-white px-2 text-[oklch(0.65_0.03_280)]">or</span>
                    </div>
                </div>

                <Tabs defaultValue="password" className="w-full">
                    <TabsList className="mb-4 grid w-full grid-cols-2 bg-[oklch(0.96_0.02_280)]">
                        <TabsTrigger value="password" className="text-xs">Password</TabsTrigger>
                        <TabsTrigger value="magic" className="text-xs">Magic Link</TabsTrigger>
                    </TabsList>

                    {/* Password login */}
                    <TabsContent value="password">
                        <form onSubmit={handlePasswordLogin} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-sm text-[oklch(0.35_0.05_280)]">Email</Label>
                                <div className="relative">
                                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                                    <Input
                                        id="email"
                                        type="email"
                                        placeholder="you@example.com"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        className="pl-9 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="password" className="text-sm text-[oklch(0.35_0.05_280)]">Password</Label>
                                <div className="relative">
                                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                                    <Input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="pl-9 pr-10 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                                        required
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
                            </div>

                            <Button
                                type="submit"
                                className="w-full gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] py-5 font-semibold text-white hover:opacity-90 hover:shadow-lg hover:shadow-[oklch(0.55_0.22_300/0.35)] transition-all duration-200"
                                disabled={loading}
                            >
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <>Sign in <ArrowRight className="h-4 w-4" /></>
                                )}
                            </Button>
                        </form>
                    </TabsContent>

                    {/* Magic link */}
                    <TabsContent value="magic">
                        {magicSent ? (
                            <div className="flex flex-col items-center gap-3 rounded-xl border border-[oklch(0.88_0.1_300)] bg-[oklch(0.97_0.04_300)] p-6 text-center">
                                <Sparkles className="h-8 w-8 text-[oklch(0.55_0.22_300)]" />
                                <p className="font-medium text-[oklch(0.3_0.05_280)]">Check your inbox</p>
                                <p className="text-sm text-[oklch(0.55_0.03_280)]">
                                    We sent a magic link to <strong>{magicEmail}</strong>
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleMagicLink} className="space-y-4">
                                <div className="space-y-1.5">
                                    <Label htmlFor="magic-email" className="text-sm text-[oklch(0.35_0.05_280)]">Email</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[oklch(0.65_0.05_280)]" />
                                        <Input
                                            id="magic-email"
                                            type="email"
                                            placeholder="you@example.com"
                                            value={magicEmail}
                                            onChange={(e) => setMagicEmail(e.target.value)}
                                            className="pl-9 border-[oklch(0.88_0.03_280)] focus-visible:ring-[oklch(0.55_0.22_300)]"
                                            required
                                        />
                                    </div>
                                </div>
                                <Button
                                    type="submit"
                                    className="w-full gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] py-5 font-semibold text-white hover:opacity-90"
                                    disabled={loading}
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Sparkles className="h-4 w-4" /> Send Magic Link</>}
                                </Button>
                            </form>
                        )}
                    </TabsContent>
                </Tabs>
            </CardContent>

            <CardFooter className="justify-center pt-0">
                <p className="text-sm text-[oklch(0.55_0.03_280)]">
                    Don&apos;t have an account?{' '}
                    <Link
                        href="/signup"
                        className="font-semibold text-[oklch(0.5_0.22_300)] hover:text-[oklch(0.45_0.25_260)] hover:underline"
                    >
                        Sign up free
                    </Link>
                </p>
            </CardFooter>
        </Card>
    )
}
