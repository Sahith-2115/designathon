import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { matchMentors } from '@/lib/mentor-matcher'
import { MentorCard } from '@/components/mentorship/mentor-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Sparkles, MessageSquare, Info, Calendar } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

export const dynamic = "force-dynamic"

export default async function MentorshipPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const { filter = 'all' } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const matchedMentors = await matchMentors(user.id, supabase)
  
  const { data: latestAssessment } = await supabase
    .from('readiness_assessments')
    .select('confidence_score')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single()

  const confidenceScore = latestAssessment?.confidence_score || 0
  const showConfidenceBanner = confidenceScore < 50

  // Filtering logic
  let filteredMentors = matchedMentors
  if (filter === 'industry') filteredMentors = matchedMentors.filter((m: any) => m.match_score >= 40) // Simplified
  if (filter === 'break') filteredMentors = matchedMentors.filter((m: any) => m.had_career_break)
  if (filter === 'expert') filteredMentors = matchedMentors.filter((m: any) => m.returnship_experience)

  const heroMentor = filteredMentors[0]
  const remainingMentors = filteredMentors.slice(1)

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-20 px-4 md:px-8">
      {/* Confidence Banner */}
      {showConfidenceBanner && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 flex gap-4 items-center">
          <div className="bg-amber-100 p-3 rounded-full shrink-0">
            <Sparkles className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <h3 className="font-bold text-amber-900 text-lg">Building confidence? A mentor can help.</h3>
            <p className="text-amber-800/80">
              Women who meet with mentors report 3x more confidence in their first month back.
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900">Find Your Mentor</h1>
            <p className="text-muted-foreground text-lg">
              Matched to your industry and unique career journey
            </p>
          </div>
          <Link href="/dashboard/mentorship/sessions">
            <Button variant="outline" className="rounded-2xl border-indigo-200 text-indigo-700 font-bold gap-2">
              <Calendar className="h-4 w-4" />
              My Sessions
            </Button>
          </Link>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 p-1.5 bg-slate-100/50 border rounded-2xl w-fit">
          <FilterTab active={filter === 'all'} label="All" value="all" />
          <FilterTab active={filter === 'industry'} label="Same Industry" value="industry" />
          <FilterTab active={filter === 'break'} label="Had Career Break" value="break" />
          <FilterTab active={filter === 'expert'} label="Returnship Expert" value="expert" />
        </div>
      </div>

      {/* Hero Match */}
      {heroMentor && (
        <section className="space-y-6">
          <div className="flex items-center gap-3">
            <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
              Our Top Recommendation
            </h2>
            <div className="h-px flex-1 bg-slate-200" />
          </div>
          <MentorCard mentor={heroMentor} isHero />
        </section>
      )}

      {/* Grid */}
      <section className="space-y-8">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-black tracking-tight">More Matched Mentors</h2>
          <div className="h-px flex-1 bg-slate-200" />
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {remainingMentors.map((mentor: any) => (
            <MentorCard key={mentor.id} mentor={mentor} />
          ))}
        </div>

        {filteredMentors.length === 0 && (
          <div className="text-center py-20 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
            <Info className="h-10 w-10 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">No mentors found matching these filters.</p>
          </div>
        )}
      </section>
    </div>
  )
}

function FilterTab({ active, label, value }: { active: boolean, label: string, value: string }) {
  return (
    <a 
      href={`/dashboard/mentorship?filter=${value}`}
      className={cn(
        "px-5 py-2 rounded-xl text-sm font-bold transition-all",
        active ? "bg-white text-indigo-600 shadow-sm border border-indigo-100" : "text-slate-500 hover:text-slate-700"
      )}
    >
      {label}
    </a>
  )
}
