'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Sparkles } from 'lucide-react'

export function RealtimeProvider({ userId }: { userId: string }) {
    const router = useRouter()

    useEffect(() => {
        if (!userId) return

        const supabase = createClient()

        const channel = supabase
            .channel('skill_gap_reports_changes')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'skill_gap_reports',
                    filter: `user_id=eq.${userId}`,
                },
                () => {
                    toast.success(
                        <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-[oklch(0.55_0.22_300)]" />
                            <span>Skill analysis updated just now!</span>
                        </div>
                    )
                    router.refresh()
                }
            )
            .subscribe()

        return () => {
            supabase.removeChannel(channel)
        }
    }, [userId, router])

    return null
}
