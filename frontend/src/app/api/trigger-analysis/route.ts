import { inngest } from "@/inngest/client"
import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const DEMO_EMAIL = "demo@reentry.app"

export async function POST(req: Request) {
    const { user_id } = await req.json()

    try {
        if (!user_id) {
            return NextResponse.json({ error: "Missing user_id" }, { status: 400 })
        }

        // Guard: skip pipeline for demo account
        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        const { data: { user } } = await supabase.auth.admin.getUserById(user_id)
        if (user?.email === DEMO_EMAIL) {
            console.log(`[trigger-analysis] Skipping pipeline for demo account (${user.email})`)
            return NextResponse.json({ message: "Demo account - skipping pipeline" })
        }

        await inngest.send({
            name: "profile.created",
            data: { user_id }
        })
        return NextResponse.json({ success: true })
    } catch (err) {
        console.error('[trigger-analysis] error:', err)
        return NextResponse.json(
            { error: "Something went wrong. Please try again." },
            { status: 500 }
        )
    }
}
