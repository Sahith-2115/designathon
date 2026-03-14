import { createClient } from '@/lib/supabase/server'
import { SkillsPageClient } from './skills-client'

export default async function SkillsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: skills }, { data: reports }] = await Promise.all([
        supabase
            .from('skills_inventory')
            .select('id, skill_name, proficiency, source, last_used')
            .eq('user_id', user!.id)
            .order('created_at', { ascending: false }),
        supabase
            .from('skill_gap_reports')
            .select('*')
            .eq('user_id', user!.id)
            .order('generated_at', { ascending: false })
            .limit(1),
    ])

    return (
        <SkillsPageClient
            skills={skills ?? []}
            latestReport={reports?.[0] ?? null}
        />
    )
}
