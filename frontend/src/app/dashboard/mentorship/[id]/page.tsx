import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { 
  Star, Users, Clock, ArrowLeft, 
  Award, Heart, Sparkles
} from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { BookingForm } from '@/components/mentorship/booking-form'

export const dynamic = "force-dynamic"

export default async function MentorProfilePage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: mentor } = await supabase
    .from('mentors')
    .select('*')
    .eq('id', id)
    .single()

  if (!mentor) notFound()

  const initials = mentor.full_name.split(' ').map((n: string) => n[0]).join('')

  return (
    <div className="max-w-5xl mx-auto pb-20 px-6">
      <Link 
        href="/dashboard/mentorship" 
        className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-indigo-600 transition-colors mb-8 group"
      >
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
        Back to Mentors
      </Link>

      <div className="grid lg:grid-cols-[1fr_350px] gap-10">
        <div className="space-y-12">
          {/* Main Info */}
          <div className="flex flex-col md:flex-row gap-8 items-center md:items-start text-center md:text-left">
            <div className="h-40 w-40 rounded-[2.5rem] bg-gradient-to-br from-indigo-600 to-blue-700 flex items-center justify-center text-white text-5xl font-black shadow-2xl shadow-indigo-200 shrink-0">
              {initials}
            </div>
            
            <div className="space-y-4 pt-4">
              <div className="space-y-1">
                <h1 className="text-4xl font-black tracking-tight font-heading">{mentor.full_name}</h1>
                <p className="text-xl text-[oklch(0.5_0.05_280)] font-medium">{mentor.specialisation}</p>
              </div>

              <div className="flex flex-wrap justify-center md:justify-start gap-4">
                 <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 rounded-full border border-amber-100 text-amber-700 text-sm font-bold">
                    <Star className="h-4 w-4 fill-amber-500 text-amber-500" /> {mentor.rating} Rating
                 </div>
                 <Badge variant="secondary" className="bg-indigo-50 text-indigo-700 border-indigo-100 px-4">
                   {mentor.industry}
                 </Badge>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-2 bg-slate-50 rounded-3xl border border-slate-100">
             <StatBox label="Experience" value={`${mentor.years_experience} yrs`} icon={<Award className="h-4 w-4" />} />
             <StatBox label="Sessions" value={mentor.session_count} icon={<Users className="h-4 w-4" />} />
             <StatBox label="Rating" value={mentor.rating} icon={<Star className="h-4 w-4" />} />
             <StatBox label="Status" value={mentor.had_career_break ? "Returner" : "Ally"} icon={<Heart className="h-4 w-4" />} />
          </div>

          {/* Bio */}
          <div className="space-y-4">
            <h2 className="text-2xl font-black tracking-tight">About {mentor.full_name.split(' ')[0]}</h2>
            <p className="text-lg leading-relaxed text-slate-600">
              {mentor.bio}
            </p>
          </div>

          {/* Specialisations */}
          <div className="space-y-4">
            <h2 className="text-2xl font-black tracking-tight">Specialisations</h2>
            <div className="flex flex-wrap gap-2">
              {mentor.specialisation.split('&').map((s: string, i: number) => (
                <Badge key={i} className="px-4 py-2 rounded-xl bg-white border-slate-200 text-slate-700 font-bold hover:bg-slate-50 transition-colors">
                  {s.trim()}
                </Badge>
              ))}
            </div>
          </div>

          {/* Why Matched */}
          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-3xl p-8 text-white space-y-4 shadow-xl shadow-indigo-100">
             <div className="flex items-center gap-2">
               <Sparkles className="h-6 w-6" />
               <h2 className="text-2xl font-black">Why we matched you</h2>
             </div>
             <p className="text-lg text-indigo-100 leading-relaxed font-medium">
               {mentor.full_name} is a great match because of their direct experience in {mentor.industry}. 
               {mentor.had_career_break ? 
                ` Having navigated a career break themselves, they understand the specific challenges you face when returning to work.` : 
                ` As an ally who has mentored many returners, they offer unique professional perspective for your transition.`}
             </p>
          </div>
        </div>

        {/* Sidebar / Booking */}
        <aside className="space-y-8">
          <BookingForm 
            mentorId={mentor.id} 
            availabilitySlots={mentor.availability_slots} 
          />
        </aside>
      </div>
    </div>
  )
}

function StatBox({ label, value, icon }: { label: string, value: string | number, icon: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center p-4 text-center space-y-1">
      <div className="text-indigo-600 bg-indigo-50 p-2 rounded-full mb-1">
        {icon}
      </div>
      <p className="text-lg font-black text-slate-900 leading-none">{value}</p>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</p>
    </div>
  )
}
