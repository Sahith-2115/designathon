import type { ReactNode } from 'react'

export default function OnboardingLayout({ children }: { children: ReactNode }) {
    return (
        <div className="min-h-screen bg-gradient-to-br from-[oklch(0.98_0.008_280)] via-white to-[oklch(0.97_0.01_260)]">
            {/* Top bar with logo */}
            <header className="flex items-center justify-center border-b border-[oklch(0.93_0.02_280)] bg-white/80 py-4 backdrop-blur-md">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] shadow">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white">
                            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                            <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <span className="text-lg font-bold tracking-tight text-[oklch(0.2_0.05_280)]">
                        ReEntry
                    </span>
                </div>
            </header>

            {/* Centered content */}
            <main className="mx-auto max-w-2xl px-4 py-10">{children}</main>
        </div>
    )
}
