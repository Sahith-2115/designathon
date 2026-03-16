import type { ReactNode } from 'react'
import { Logo } from '@/components/shared/logo'
import Link from 'next/link'

export default function OnboardingLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-[oklch(0.98_0.008_280)] via-white to-[oklch(0.97_0.01_260)]">
            {/* Top bar with logo */}
            <header className="flex items-center justify-center border-b border-[oklch(0.93_0.02_280)] bg-white/80 py-4 backdrop-blur-md">
                <Link href="/">
                    <Logo size="md" />
                </Link>
            </header>

            {/* Centered content */}
            <main className="mx-auto max-w-2xl px-4 py-10">{children}</main>
        </div>
    )
}
