import type { ReactNode } from 'react'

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
                <div className="mb-8 flex flex-col items-center gap-2">
                    <div className="flex items-center gap-2">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] shadow-lg">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-white">
                                <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" />
                                <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                            </svg>
                        </div>
                        <span className="text-xl font-bold tracking-tight text-[oklch(0.2_0.05_280)]">
                            ReEntry
                        </span>
                    </div>
                    <p className="text-sm text-[oklch(0.55_0.03_280)]">
                        Your career comeback starts here
                    </p>
                </div>
                {children}
            </div>
        </div>
    )
}
