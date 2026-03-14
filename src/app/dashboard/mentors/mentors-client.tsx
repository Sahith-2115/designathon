'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from '@/components/ui/dialog'
import { Star, Clock, Users, CheckCircle2, Calendar, Loader2, Video } from 'lucide-react'

interface AvailabilitySlot { day: string; time: string }

interface Mentor {
    id: string
    full_name: string
    industry?: string
    specialisation?: string
    years_experience?: number
    had_career_break: boolean
    returnship_experience: boolean
    availability_slots: AvailabilitySlot[]
    bio?: string
    avatar_url?: string
    rating?: number
    session_count?: number
    existingSession: { status: string; scheduled_at: string } | null
}

function MentorCard({ mentor, onBook }: {
    mentor: Mentor
    onBook: (mentor: Mentor) => void
}) {
    const initials = mentor.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()

    return (
        <div className="flex flex-col rounded-2xl border border-[oklch(0.92_0.02_280)] bg-white p-5 shadow-sm transition-all hover:shadow-md">
            {/* Header */}
            <div className="mb-4 flex items-start gap-3">
                <Avatar className="h-14 w-14 border-2 border-[oklch(0.88_0.08_300)]">
                    <AvatarImage src={mentor.avatar_url} alt={mentor.full_name} />
                    <AvatarFallback className="bg-gradient-to-br from-[oklch(0.85_0.1_300)] to-[oklch(0.75_0.15_260)] text-sm font-bold text-white">
                        {initials}
                    </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <h3 className="font-bold text-[oklch(0.2_0.05_280)]">{mentor.full_name}</h3>
                    <p className="text-xs text-[oklch(0.55_0.03_280)]">{mentor.specialisation}</p>
                    <p className="text-xs text-[oklch(0.65_0.03_280)]">{mentor.industry}</p>
                </div>
                {mentor.rating && (
                    <div className="flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-600">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {mentor.rating}
                    </div>
                )}
            </div>

            {/* Stats */}
            <div className="mb-3 flex flex-wrap gap-2">
                {mentor.years_experience && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.96_0.02_280)] px-2.5 py-1 text-xs text-[oklch(0.5_0.05_280)]">
                        <Users className="h-3 w-3" /> {mentor.years_experience}y exp
                    </span>
                )}
                {mentor.session_count !== undefined && mentor.session_count > 0 && (
                    <span className="flex items-center gap-1 rounded-full bg-[oklch(0.96_0.02_280)] px-2.5 py-1 text-xs text-[oklch(0.5_0.05_280)]">
                        <Video className="h-3 w-3" /> {mentor.session_count} sessions
                    </span>
                )}
                {mentor.had_career_break && (
                    <span className="rounded-full bg-[oklch(0.97_0.04_300)] px-2.5 py-1 text-xs font-medium text-[oklch(0.45_0.18_300)]">
                        ✦ Had a break
                    </span>
                )}
                {mentor.returnship_experience && (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                        Returnship exp
                    </span>
                )}
            </div>

            {/* Bio */}
            {mentor.bio && (
                <p className="mb-4 line-clamp-3 flex-1 text-xs leading-relaxed text-[oklch(0.5_0.03_280)]">
                    {mentor.bio}
                </p>
            )}

            {/* Availability */}
            {mentor.availability_slots?.length > 0 && (
                <div className="mb-4">
                    <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[oklch(0.6_0.03_280)]">Available</p>
                    <div className="flex flex-wrap gap-1.5">
                        {mentor.availability_slots.slice(0, 3).map((slot, i) => (
                            <span key={i} className="flex items-center gap-1 rounded-full border border-[oklch(0.9_0.02_280)] px-2 py-0.5 text-[10px] text-[oklch(0.55_0.03_280)]">
                                <Clock className="h-2.5 w-2.5" /> {slot.day} {slot.time}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* CTA */}
            {mentor.existingSession ? (
                <div className="flex items-center gap-2 rounded-lg bg-[oklch(0.97_0.04_300)] p-2.5">
                    <CheckCircle2 className="h-4 w-4 text-[oklch(0.55_0.22_300)]" />
                    <span className="text-xs font-medium text-[oklch(0.45_0.18_300)] capitalize">
                        Session {mentor.existingSession.status}
                    </span>
                </div>
            ) : (
                <Button
                    onClick={() => onBook(mentor)}
                    className="w-full gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-sm font-semibold text-white hover:opacity-90"
                >
                    <Calendar className="h-4 w-4" /> Book a Session
                </Button>
            )}
        </div>
    )
}

interface BookingDialogProps {
    mentor: Mentor | null
    userId: string
    onClose: () => void
    onSuccess: (mentorId: string) => void
}

function BookingDialog({ mentor, userId, onClose, onSuccess }: BookingDialogProps) {
    const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null)
    const [loading, setLoading] = useState(false)

    if (!mentor) return null

    const slots = mentor.availability_slots ?? []

    // Generate next occurrence dates for each slot
    const dayIndex: Record<string, number> = { Sunday: 0, Monday: 1, Tuesday: 2, Wednesday: 3, Thursday: 4, Friday: 5, Saturday: 6 }

    function nextOccurrence(day: string, time: string) {
        const now = new Date()
        const target = dayIndex[day] ?? 1
        let diff = target - now.getDay()
        if (diff <= 0) diff += 7
        const date = new Date(now)
        date.setDate(now.getDate() + diff)
        const [h, m] = time.split(':')
        date.setHours(parseInt(h), parseInt(m), 0, 0)
        return date
    }

    async function confirmBooking() {
        if (!selectedSlot) { toast.error('Please select a time slot'); return }
        if (!mentor) return
        setLoading(true)
        try {
            const supabase = createClient()
            const scheduledAt = nextOccurrence(selectedSlot.day, selectedSlot.time)
            const { error } = await supabase.from('mentor_sessions').insert({
                user_id: userId,
                mentor_id: mentor.id,
                scheduled_at: scheduledAt.toISOString(),
                status: 'pending',
                duration_minutes: 60,
                meeting_url: `https://meet.google.com/reentry-${mentor.id.slice(0, 8)}`,
            })
            if (error) throw error
            toast.success(`Session requested with ${mentor.full_name}!`)
            onSuccess(mentor.id)
            onClose()
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Booking failed')
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={!!mentor} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>Book a session</DialogTitle>
                    <DialogDescription>
                        Select a time that works for you with {mentor.full_name}
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-2 space-y-4">
                    {slots.length === 0 ? (
                        <p className="text-sm text-[oklch(0.6_0.03_280)]">No availability slots listed</p>
                    ) : (
                        <div className="grid gap-2">
                            {slots.map((slot, i) => {
                                const date = nextOccurrence(slot.day, slot.time)
                                const label = date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + slot.time
                                const isSelected = selectedSlot?.day === slot.day && selectedSlot?.time === slot.time
                                return (
                                    <button
                                        key={i}
                                        onClick={() => setSelectedSlot(slot)}
                                        className={cn(
                                            'flex items-center gap-3 rounded-xl border p-3 text-left transition-all',
                                            isSelected
                                                ? 'border-[oklch(0.55_0.22_300)] bg-[oklch(0.97_0.04_300)] text-[oklch(0.4_0.15_300)]'
                                                : 'border-[oklch(0.9_0.02_280)] hover:border-[oklch(0.7_0.1_300)] hover:bg-[oklch(0.98_0.02_280)]'
                                        )}
                                    >
                                        <Calendar className={cn('h-4 w-4', isSelected ? 'text-[oklch(0.55_0.22_300)]' : 'text-[oklch(0.6_0.03_280)]')} />
                                        <span className="text-sm font-medium">{label}</span>
                                        {isSelected && <CheckCircle2 className="ml-auto h-4 w-4 text-[oklch(0.55_0.22_300)]" />}
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    <Button
                        onClick={confirmBooking}
                        disabled={!selectedSlot || loading}
                        className="w-full gap-2 bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] font-semibold text-white hover:opacity-90"
                    >
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                        Confirm Booking
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}

interface MentorsClientProps {
    mentors: Mentor[]
    userId: string
}

export function MentorsClient({ mentors: initialMentors, userId }: MentorsClientProps) {
    const [mentors, setMentors] = useState<Mentor[]>(initialMentors)
    const [bookingMentor, setBookingMentor] = useState<Mentor | null>(null)
    const [industryFilter, setIndustryFilter] = useState<string>('all')

    const industries = ['all', ...Array.from(new Set(mentors.map((m) => m.industry).filter(Boolean))) as string[]]

    const filtered = mentors
        .filter((m) => industryFilter === 'all' || m.industry === industryFilter)

    function handleBookSuccess(mentorId: string) {
        setMentors((prev) =>
            prev.map((m) => m.id === mentorId
                ? { ...m, existingSession: { status: 'pending', scheduled_at: new Date().toISOString() } }
                : m
            )
        )
    }

    return (
        <div className="min-h-screen p-6 md:p-8">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[oklch(0.2_0.05_280)]">Mentorship</h1>
                <p className="mt-1 text-sm text-[oklch(0.55_0.03_280)]">
                    Connect with women who&apos;ve been where you are and come out the other side
                </p>
            </div>

            {/* Industry filter */}
            <div className="mb-6 flex flex-wrap gap-2">
                {industries.map((ind) => (
                    <button
                        key={ind}
                        onClick={() => setIndustryFilter(ind)}
                        className={cn(
                            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all',
                            industryFilter === ind
                                ? 'border-[oklch(0.55_0.22_300)] bg-gradient-to-r from-[oklch(0.55_0.22_300)] to-[oklch(0.45_0.25_260)] text-white shadow-sm'
                                : 'border-[oklch(0.88_0.03_280)] text-[oklch(0.5_0.05_280)] hover:border-[oklch(0.7_0.1_300)]'
                        )}
                    >
                        {ind === 'all' ? 'All specialisms' : ind}
                    </button>
                ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {filtered.map((mentor) => (
                    <MentorCard key={mentor.id} mentor={mentor} onBook={setBookingMentor} />
                ))}
            </div>

            <BookingDialog
                mentor={bookingMentor}
                userId={userId}
                onClose={() => setBookingMentor(null)}
                onSuccess={handleBookSuccess}
            />
        </div>
    )
}
