'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Star, Users, Calendar, ArrowRight, UserCircle, CheckCircle2, Award } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Mentor {
  id: string
  full_name: string
  specialisation: string
  industry: string
  match_score: number
  had_career_break: boolean
  returnship_experience: boolean
  rating: number
  session_count: number
  bio: string
  availability_slots: string[]
}

interface MentorCardProps {
  mentor: Mentor
  isHero?: boolean
}

export function MentorCard({ mentor, isHero }: MentorCardProps) {
  const router = useRouter()
  const initials = mentor.full_name.split(' ').map(n => n[0]).join('')
  
  const scoreColor = mentor.match_score >= 80 ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                    mentor.match_score >= 60 ? 'bg-amber-100 text-amber-700 border-amber-200' :
                    'bg-slate-100 text-slate-700 border-slate-200'

  return (
    <div className={cn(
      "group relative overflow-hidden flex flex-col rounded-3xl border transition-all duration-300",
      isHero ? "md:flex-row bg-gradient-to-br from-indigo-50 via-white to-blue-50 border-indigo-200 shadow-xl shadow-indigo-100/50 p-8 md:p-10" : "bg-white hover:shadow-lg hover:border-indigo-100 p-6"
    )}>
      {isHero && (
        <div className="absolute top-0 right-0 p-6">
          <Badge className="bg-amber-100 text-amber-700 border-amber-200 flex gap-1 items-center px-4 py-1 text-xs font-bold uppercase tracking-wider">
            <Award className="h-3 w-3" /> Best Match for You
          </Badge>
        </div>
      )}

      {/* Avatar Section */}
      <div className={cn(
        "flex flex-col items-center",
        isHero ? "md:items-start md:pr-10 shrink-0" : "mb-6"
      )}>
        <div className={cn(
          "flex items-center justify-center rounded-3xl text-white font-black shadow-inner",
          isHero ? "h-32 w-32 text-4xl bg-gradient-to-br from-indigo-600 to-blue-700 mb-6" : "h-20 w-20 text-2xl bg-gradient-to-br from-indigo-400 to-blue-500 mb-4"
        )}>
          {initials}
        </div>
        
        <div className={cn(
          "px-3 py-1 rounded-full border text-xs font-bold",
          scoreColor
        )}>
          {mentor.match_score}% Match
        </div>
      </div>

      {/* Info Section */}
      <div className="flex-1 space-y-4">
        <div>
          <h3 className={cn("font-black tracking-tight", isHero ? "text-3xl" : "text-xl")}>{mentor.full_name}</h3>
          <p className="text-[oklch(0.45_0.05_280)] font-medium">{mentor.specialisation}</p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="px-2 py-0 h-5 text-[10px] uppercase font-bold tracking-widest bg-indigo-50 text-indigo-700 border-indigo-100">
              {mentor.industry}
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {mentor.had_career_break && (
             <Badge variant="outline" className="text-[10px] gap-1 border-indigo-100 text-indigo-600 bg-white">
               <UserCircle className="h-3 w-3" /> Had career break
             </Badge>
          )}
          {mentor.returnship_experience && (
             <Badge variant="outline" className="text-[10px] gap-1 border-emerald-100 text-emerald-600 bg-white">
               <CheckCircle2 className="h-3 w-3" /> Returnship Expert
             </Badge>
          )}
        </div>

        <div className="flex items-center gap-4 text-sm text-[oklch(0.55_0.03_280)] font-medium">
          <div className="flex items-center gap-1">
            <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
            <span className="text-slate-900">{mentor.rating}</span>
          </div>
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4 text-slate-400" />
            <span>{mentor.session_count} sessions held</span>
          </div>
        </div>

        <p className={cn(
          "text-[oklch(0.5_0.03_280)] leading-relaxed",
          isHero ? "text-lg max-w-2xl" : "text-sm line-clamp-2"
        )}>
          {mentor.bio}
        </p>

        {!isHero && (
          <div className="pt-4 flex items-center gap-2">
            {mentor.availability_slots.slice(0, 2).map((slot, i) => (
              <span key={i} className="text-[10px] font-bold bg-slate-50 text-slate-500 border border-slate-100 px-2 py-1 rounded-lg">
                <Calendar className="h-2.5 w-2.5 inline mr-1" /> {slot}
              </span>
            ))}
            {mentor.availability_slots.length > 2 && (
              <span className="text-[10px] font-bold text-slate-400">+{mentor.availability_slots.length - 2}</span>
            )}
          </div>
        )}

        <div className="pt-6 flex flex-wrap gap-3">
          <Button 
            onClick={() => router.push(`/dashboard/mentorship/${mentor.id}`)}
            className="rounded-2xl border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 font-bold"
            variant="outline"
          >
            View Profile
          </Button>
          <Button 
            onClick={() => router.push(`/dashboard/mentorship/${mentor.id}#book`)}
            className="rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 shadow-lg shadow-indigo-200"
          >
            Book Session
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
