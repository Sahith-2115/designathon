import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url)
    const code = searchParams.get("code")
    const next = searchParams.get("next") ?? "/dashboard"

    if (code) {
        const cookieStore = await cookies()
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll()
                    },
                    setAll(cookiesToSet) {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        )
                    },
                },
            }
        )

        const { error } = await supabase.auth.exchangeCodeForSession(code)

        if (!error) {
            const { data: { user } } = await supabase.auth.getUser()

            if (user) {
                // Check if profile exists and onboarding is complete
                const { data: profile } = await supabase
                    .from("profiles")
                    .select("onboarding_complete")
                    .eq("id", user.id)
                    .single()

                // New user or onboarding not complete → go to onboarding
                if (!profile || !profile.onboarding_complete) {
                    return NextResponse.redirect(`${origin}/onboarding`)
                }
            }

            // Existing user with complete profile → go to dashboard
            return NextResponse.redirect(`${origin}${next}`)
        }
    }

    // Error fallback → back to login with error param
    return NextResponse.redirect(`${origin}/login?error=oauth`)
}
