import { createClient } from '@/lib/supabase/server'
import { RoadmapClient } from './roadmap-client'

export default async function RoadmapPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: items }, { data: reports }] = await Promise.all([
        supabase
            .from('learning_paths')
            .select('*')
            .eq('user_id', user!.id)
            .order('week_number', { ascending: true }),
        supabase
            .from('skill_gap_reports')
            .select('id')
            .eq('user_id', user!.id)
            .limit(1),
    ])

    return (
        <RoadmapClient
            initialItems={items ?? []}
            hasGapReport={(reports?.length ?? 0) > 0}
        />
    )
}
