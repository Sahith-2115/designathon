import { inngest } from "@/inngest/client"
import { NextResponse } from "next/server"

export async function POST(req: Request) {
    const { user_id } = await req.json()
    await inngest.send({
        name: "profile.created",
        data: { user_id }
    })
    return NextResponse.json({ success: true })
}
