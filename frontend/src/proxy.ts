import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

const PROTECTED_PATHS = ['/dashboard', '/jobs', '/mentors', '/profile']
const AUTH_PATHS = ['/login', '/signup']

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl
    const { supabaseResponse, user, supabase } = await updateSession(request)

    // ── Not logged in ──────────────────────────────────────────────────────────
    if (!user) {
        const isProtected =
            PROTECTED_PATHS.some((p) => pathname.startsWith(p)) ||
            pathname.startsWith('/onboarding')

        if (isProtected) {
            const loginUrl = request.nextUrl.clone()
            loginUrl.pathname = '/login'
            return NextResponse.redirect(loginUrl)
        }
        return supabaseResponse
    }

    // ── Logged in — redirect away from auth pages ──────────────────────────────
    if (AUTH_PATHS.some((p) => pathname.startsWith(p))) {
        const dashboardUrl = request.nextUrl.clone()
        dashboardUrl.pathname = '/dashboard'
        return NextResponse.redirect(dashboardUrl)
    }

    // ── Onboarding guard ───────────────────────────────────────────────────────
    // Skip the check if already on /onboarding or auth callback
    if (!pathname.startsWith('/onboarding') && !pathname.startsWith('/auth')) {
        const { data: profile } = await supabase
            .from('profiles')
            .select('onboarding_complete')
            .eq('id', user.id)
            .single()

        if (profile && profile.onboarding_complete === false) {
            const onboardingUrl = request.nextUrl.clone()
            onboardingUrl.pathname = '/onboarding'
            return NextResponse.redirect(onboardingUrl)
        }
    }

    return supabaseResponse
}

export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}
