import { createClient } from '@/lib/supabase/server'
import { SkillsClient } from './skills-client'
import { redirect } from 'next/navigation'

export const dynamic = "force-dynamic"

export default async function SkillsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) redirect("/login")

    const { data: report } = await supabase
        .from('skill_gap_reports')
        .select('*')
        .eq('user_id', user.id)
        .order('generated_at', { ascending: false })
        .limit(1)
        .single()

    return <SkillsClient initialReport={report ?? null} />
}
