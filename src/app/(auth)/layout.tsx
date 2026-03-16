import type { ReactNode } from 'react'
import { Logo } from '@/components/shared/logo'

export default function AuthLayout({ children }: { children: ReactNode }) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[oklch(0.98_0.005_280)]">
            {/* Subtle dot-grid background */}
            <div
                className="pointer-events-none absolute inset-0 opacity-40"
                style={{
                    backgroundImage:
                        'radial-gradient(circle, oklch(0.7 0.15 300) 1px, transparent 1px)',
                    backgroundSize: '28px 28px',
                }}
            />
            {/* Gradient orbs */}
            <div className="pointer-events-none absolute -top-32 left-1/2 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-[oklch(0.88_0.12_300/0.25)] blur-3xl" />
            <div className="pointer-events-none absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-[oklch(0.85_0.15_220/0.2)] blur-3xl" />

            <div className="relative z-10 w-full max-w-md px-4">
                {/* Logo */}
                <Logo size="lg" showSubtext className="mb-8" />
                {children}
            </div>
        </div>
    )
}
