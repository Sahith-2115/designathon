import type { ReactNode } from 'react'
import { createClient } from '@/lib/supabase/server'
import { DashboardSidebarClient } from '@/components/dashboard/sidebar-client'

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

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
            {children}
        </DashboardSidebarClient>
    )
}
