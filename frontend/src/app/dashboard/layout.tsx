import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { DashboardSidebarClient } from '@/components/dashboard/sidebar-client'
import { RealtimeProvider } from '@/components/dashboard/realtime-provider'
import { redirect } from 'next/navigation'

export const dynamic = "force-dynamic"

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) redirect("/login")

    const { data: profile } = user
        ? await supabase
            .from('profiles')
            .select('full_name')
            .eq('id', user.id)
            .single()
        : { data: null }

    return (
        <DashboardSidebarClient
            userEmail={user?.email}
            userName={profile?.full_name ?? user?.user_metadata?.full_name}
            avatarUrl={user?.user_metadata?.avatar_url}
        >
            <div className="flex-1 w-full max-w-7xl mx-auto md:p-8 p-4 min-h-screen">
                {user && <RealtimeProvider userId={user.id} />}
                {children}
            </div>
        </DashboardSidebarClient>
    )
}
