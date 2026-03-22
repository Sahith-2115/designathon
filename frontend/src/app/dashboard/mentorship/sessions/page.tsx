import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar, Clock, Video, Info, ChevronRight, MessageSquare } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { CancelSessionButton } from '@/components/mentorship/cancel-session-button'

export const dynamic = "force-dynamic"

export default async function SessionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: sessions } = await supabase
    .from('mentor_sessions')
    .select(`
      *,
      mentors (*)
    `)
    .eq('user_id', user.id)
    .order('scheduled_at', { ascending: false })

  const upcoming = sessions?.filter(s => s.status === 'pending' || s.status === 'confirmed') || []
  const past = sessions?.filter(s => s.status === 'completed' || s.status === 'cancelled') || []

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20 px-6">
      <div className="space-y-2">
        <h1 className="text-4xl font-black tracking-tight text-slate-900">Your Sessions</h1>
        <p className="text-muted-foreground text-lg font-medium">Manage your mentorship journey and upcoming meetings</p>
      </div>

      <div className="space-y-10">
        <section className="space-y-6">
          <div className="flex items-center gap-3">
             <h2 className="text-2xl font-black tracking-tight">Upcoming</h2>
             <Badge className="bg-indigo-100 text-indigo-700 font-bold border-indigo-200">{upcoming.length}</Badge>
             <div className="h-px flex-1 bg-slate-100" />
          </div>

          <div className="grid gap-4">
            {upcoming.length > 0 ? upcoming.map((session) => (
              <SessionCard key={session.id} session={session} isUpcoming />
            )) : (
              <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-3xl py-16 text-center space-y-4">
                <Calendar className="h-10 w-10 text-slate-300 mx-auto" />
                <p className="text-slate-500 font-bold">No upcoming sessions booked yet.</p>
                <Link href="/dashboard/mentorship">
                  <Button className="bg-indigo-600 text-white font-bold rounded-2xl h-12 px-8 mt-2">
                    Browse Mentors <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </section>

        <section className="space-y-6">
          <div className="flex items-center gap-3">
             <h2 className="text-2xl font-black tracking-tight opacity-50">Past Sessions</h2>
             <div className="h-px flex-1 bg-slate-100" />
          </div>

          <div className="grid gap-4">
             {past.map((session) => (
               <SessionCard key={session.id} session={session} />
             ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function SessionCard({ session, isUpcoming }: { session: any, isUpcoming?: boolean }) {
  const statusColors: any = {
    pending: 'bg-amber-100 text-amber-700 border-amber-200',
    confirmed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    completed: 'bg-slate-100 text-slate-500 border-slate-200',
    cancelled: 'bg-red-50 text-red-500 border-red-100',
  }

  const date = new Date(session.scheduled_at)

  return (
    <div className={cn(
      "p-6 rounded-3xl border transition-all",
      isUpcoming ? "bg-white shadow-lg shadow-slate-100/50 border-slate-100" : "bg-slate-50/50 opacity-80 border-transparent"
    )}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
           <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-600 flex items-center justify-center text-white text-xl font-black shrink-0">
             {session.mentors.full_name[0]}
           </div>
           <div className="space-y-1">
             <div className="flex items-center gap-3">
               <h3 className="text-xl font-black text-slate-900">{session.mentors.full_name}</h3>
               <Badge className={cn("px-3 h-5 text-[10px] font-black uppercase tracking-widest", statusColors[session.status])}>
                 {session.status}
               </Badge>
             </div>
             <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">{session.mentors.specialisation}</p>
           </div>
        </div>

        <div className="flex flex-col md:items-end gap-2">
           <div className="flex items-center gap-2 text-slate-700 font-bold">
              <Calendar className="h-4 w-4 text-indigo-500" />
              {date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
           </div>
           <div className="flex items-center gap-2 text-slate-500 font-bold text-sm">
              <Clock className="h-4 w-4 text-indigo-300" />
              {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} • 60 min
           </div>
        </div>

        {isUpcoming && (
          <div className="flex gap-2">
             <CancelSessionButton sessionId={session.id} />
             <Button disabled className="rounded-xl bg-slate-100 text-slate-400 font-bold border-slate-200">
               <Video className="mr-2 h-4 w-4" />
               Link Pending
             </Button>
          </div>
        )}
      </div>

      {session.notes && (
        <div className="mt-6 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
           <div className="flex items-start gap-3">
             <MessageSquare className="h-4 w-4 text-indigo-500 mt-1 shrink-0" />
             <div className="space-y-1">
               <p className="text-xs font-black uppercase tracking-widest text-indigo-400">Discussion Notes</p>
               <p className="text-sm text-indigo-900 font-medium leading-relaxed italic">"{session.notes}"</p>
             </div>
           </div>
        </div>
      )}
    </div>
  )
}
