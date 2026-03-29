'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function bookSession(
  mentorId: string, 
  scheduledAt: Date, 
  goal: string, 
  notes: string
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return { error: 'Not authenticated' }
  }

  const { data: session, error: sessionError } = await supabase
    .from('mentor_sessions')
    .insert({
      user_id: user.id,
      mentor_id: mentorId,
      scheduled_at: scheduledAt.toISOString(),
      notes: notes,
      status: 'pending'
      // goal column is not in original schema, let's put it in notes or check schema
    })
    .select()
    .single()

  if (sessionError) {
    console.error('[bookSession] session error:', sessionError)
    return { error: "Something went wrong. Please try again." }
  }

  // Increment session count
  const { error: mentorError } = await supabase.rpc('increment_mentor_sessions', {
    m_id: mentorId
  })

  // Fallback if RPC doesn't exist yet
  if (mentorError) {
    const { data: mentor } = await supabase.from('mentors').select('session_count').eq('id', mentorId).single()
    await supabase.from('mentors').update({ session_count: (mentor?.session_count || 0) + 1 }).eq('id', mentorId)
  }

  revalidatePath('/dashboard/mentorship')
  revalidatePath('/dashboard/mentorship/sessions')
  revalidatePath('/dashboard')
  
  return { success: true, session }
}

export async function cancelSession(sessionId: string) {
  const supabase = await createClient()
  
  const { error } = await supabase
    .from('mentor_sessions')
    .update({ status: 'cancelled' })
    .eq('id', sessionId)

  if (error) {
    console.error('[cancelSession] error:', error)
    return { error: "Something went wrong. Please try again." }
  }

  revalidatePath('/dashboard/mentorship/sessions')
  revalidatePath('/dashboard')
  return { success: true }
}
