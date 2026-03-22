import { createClient } from '@/lib/supabase/server'
import { MentorsClient } from './mentors-client'

export default async function MentorsPage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: mentors }, { data: sessions }] = await Promise.all([
        supabase
            .from('mentors')
            .select('*')
            .order('rating', { ascending: false }),
        supabase
            .from('mentor_sessions')
            .select('mentor_id, status, scheduled_at')
            .eq('user_id', user!.id),
    ])

    const sessionMap = new Map(
        (sessions ?? []).map((s) => [s.mentor_id, { status: s.status, scheduled_at: s.scheduled_at }])
    )

    const enrichedMentors = (mentors ?? []).map((m) => ({
        ...m,
        existingSession: sessionMap.get(m.id) ?? null,
    }))

    return <MentorsClient mentors={enrichedMentors} userId={user!.id} />
}
