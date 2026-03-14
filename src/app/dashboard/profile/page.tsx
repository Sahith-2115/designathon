import { createClient } from '@/lib/supabase/server'
import { ProfileClient } from './profile-client'

export default async function ProfilePage() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    const [{ data: profile }, { data: snapshots }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user!.id).single(),
        supabase
            .from('progress_snapshots')
            .select('*')
            .eq('user_id', user!.id)
            .order('snapshot_date', { ascending: true })
            .limit(8),
    ])

    return (
        <ProfileClient
            profile={profile}
            userEmail={user!.email!}
            snapshots={snapshots ?? []}
        />
    )
}
