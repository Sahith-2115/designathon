'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import {
    LayoutDashboard,
    BrainCircuit,
    Map,
    Briefcase,
    Users,
    UserCircle2,
    LogOut,
    Menu,
    X,
    ChevronRight,
} from 'lucide-react'

const NAV_LINKS = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/skills', label: 'Skill Analysis', icon: BrainCircuit },
    { href: '/dashboard/roadmap', label: 'My Roadmap', icon: Map },
    { href: '/dashboard/jobs', label: 'Job Matches', icon: Briefcase },
    { href: '/dashboard/mentors', label: 'Mentorship', icon: Users },
    { href: '/dashboard/profile', label: 'Profile', icon: UserCircle2 },
]

interface SidebarContentProps {
    pathname: string
    userEmail?: string
    userName?: string
    avatarUrl?: string
    onSignOut: () => void
    onClose?: () => void
}

function SidebarContent({
    pathname,
    userEmail,
    userName,
    avatarUrl,
    onSignOut,
    onClose,
}: SidebarContentProps) {
    const initials = userName
        ? userName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
        : 'U'

    return (
        <div className="flex h-full flex-col">
            {/* Logo */}
            <div className="flex items-center justify-between border-b border-[oklch(0.93_0.02_280)] px-5 py-4">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] shadow">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white">
                            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <span className="text-base font-bold tracking-tight text-[oklch(0.2_0.05_280)]">ReEntry</span>
                </div>
                {onClose && (
                    <button onClick={onClose} className="text-[oklch(0.6_0.03_280)] hover:text-[oklch(0.3_0.05_280)]">
                        <X className="h-5 w-5" />
                    </button>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
                <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-widest text-[oklch(0.65_0.05_280)]">
                    Navigation
                </p>
                {NAV_LINKS.map(({ href, label, icon: Icon }) => {
                    const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
                    return (
                        <Link
                            key={href}
                            href={href}
                            onClick={onClose}
                            className={cn(
                                'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                                isActive
                                    ? 'bg-gradient-to-r from-[oklch(0.55_0.22_300/0.12)] to-[oklch(0.45_0.25_260/0.08)] text-[oklch(0.45_0.22_300)] shadow-sm'
                                    : 'text-[oklch(0.45_0.05_280)] hover:bg-[oklch(0.96_0.02_280)] hover:text-[oklch(0.3_0.05_280)]'
                            )}
                        >
                            <Icon
                                className={cn(
                                    'h-4 w-4 shrink-0',
                                    isActive ? 'text-[oklch(0.55_0.22_300)]' : 'text-[oklch(0.6_0.05_280)] group-hover:text-[oklch(0.45_0.1_300)]'
                                )}
                            />
                            {label}
                            {isActive && (
                                <ChevronRight className="ml-auto h-3 w-3 text-[oklch(0.55_0.22_300)]" />
                            )}
                        </Link>
                    )
                })}
            </nav>

            {/* User section */}
            <div className="border-t border-[oklch(0.93_0.02_280)] p-3">
                <div className="flex items-center gap-3 rounded-lg p-2">
                    <Avatar className="h-8 w-8 border-2 border-[oklch(0.88_0.08_300)]">
                        <AvatarImage src={avatarUrl} alt={userName} />
                        <AvatarFallback className="bg-gradient-to-br from-[oklch(0.85_0.1_300)] to-[oklch(0.75_0.15_260)] text-xs font-semibold text-white">
                            {initials}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <p className="truncate text-xs font-semibold text-[oklch(0.3_0.05_280)]">
                            {userName || 'Welcome back'}
                        </p>
                        <p className="truncate text-[10px] text-[oklch(0.6_0.03_280)]">
                            {userEmail}
                        </p>
                    </div>
                    <button
                        onClick={onSignOut}
                        title="Sign out"
                        className="rounded p-1 text-[oklch(0.65_0.03_280)] hover:bg-red-50 hover:text-red-500 transition-colors"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}

interface DashboardSidebarClientProps {
    userEmail?: string
    userName?: string
    avatarUrl?: string
    children: React.ReactNode
}

export function DashboardSidebarClient({
    userEmail,
    userName,
    avatarUrl,
    children,
}: DashboardSidebarClientProps) {
    const pathname = usePathname()
    const router = useRouter()
    const supabase = createClient()
    const [mobileOpen, setMobileOpen] = useState(false)

    async function handleSignOut() {
        await supabase.auth.signOut()
        toast.success('Signed out successfully')
        router.push('/login')
        router.refresh()
    }

    return (
        <div className="flex min-h-screen bg-[oklch(0.98_0.005_280)]">
            {/* Desktop sidebar */}
            <aside className="fixed inset-y-0 left-0 z-30 hidden w-56 flex-col border-r border-[oklch(0.93_0.02_280)] bg-white md:flex">
                <SidebarContent
                    pathname={pathname}
                    userEmail={userEmail}
                    userName={userName}
                    avatarUrl={avatarUrl}
                    onSignOut={handleSignOut}
                />
            </aside>

            {/* Mobile top bar */}
            <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-[oklch(0.93_0.02_280)] bg-white/90 px-4 py-3 backdrop-blur-md md:hidden">
                <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)]">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-white">
                            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <span className="text-sm font-bold text-[oklch(0.2_0.05_280)]">ReEntry</span>
                </div>

                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Menu className="h-5 w-5 text-[oklch(0.4_0.05_280)]" />
                        </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-56 p-0">
                        <SidebarContent
                            pathname={pathname}
                            userEmail={userEmail}
                            userName={userName}
                            avatarUrl={avatarUrl}
                            onSignOut={handleSignOut}
                            onClose={() => setMobileOpen(false)}
                        />
                    </SheetContent>
                </Sheet>
            </div>

            {/* Page content */}
            <main className="flex-1 md:pl-56">
                <div className="pt-14 md:pt-0">{children}</div>
            </main>
        </div>
    )
}
