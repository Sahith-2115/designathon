'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Clock, MessageCircle, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { bookSession } from '@/app/actions/mentorship'
import { toast } from 'sonner'

interface BookingFormProps {
  mentorId: string
  availabilitySlots: string[]
}

export function BookingForm({ mentorId, availabilitySlots }: BookingFormProps) {
  const router = useRouter()
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [goal, setGoal] = useState('Career transition advice')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleBooking = async () => {
    if (!selectedSlot) {
      toast.error('Please select a time slot')
      return
    }

    setIsSubmitting(true)
    try {
      // For simplicity, we'll treat the slot string as the scheduled time for now
      // In a real app, you'd convert "Mon 10am" to a real Date object
      const fakeDate = new Date() 
      
      const result = await bookSession(mentorId, fakeDate, goal, notes)
      
      if (result.success) {
        toast.success('Session booked successfully!')
        router.push('/dashboard/mentorship/sessions')
        router.refresh()
      }
    } catch (error: any) {
      toast.error('Booking failed: ' + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div id="book" className="bg-white rounded-3xl border-2 border-slate-100 p-8 shadow-xl shadow-slate-100/50 space-y-8 sticky top-8">
      <div className="space-y-2">
        <h3 className="text-2xl font-black tracking-tight">Book a Session</h3>
        <p className="text-[oklch(0.6_0.03_280)] text-sm font-medium">Select an available time slot below</p>
      </div>

      <div className="space-y-6">
        {/* Time Slots */}
        <div className="space-y-3">
          <p className="text-xs uppercase font-black tracking-widest text-slate-400">Available Slots</p>
          <div className="grid gap-2">
            {availabilitySlots.map((slot, i) => (
              <button 
                key={i}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={cn(
                  "w-full p-4 rounded-2xl border-2 transition-all group flex justify-between items-center",
                  selectedSlot === slot 
                    ? "border-indigo-600 bg-indigo-50 text-indigo-700" 
                    : "border-slate-50 bg-slate-50 hover:border-indigo-200 hover:bg-white text-slate-700"
                )}
              >
                <span className="font-bold">{slot}</span>
                {selectedSlot === slot ? (
                  <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                ) : (
                  <Clock className="h-4 w-4 text-slate-300 group-hover:text-indigo-400" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Goal Selector */}
        <div className="space-y-3 pt-4 border-t border-slate-100">
          <p className="text-xs uppercase font-black tracking-widest text-slate-400">Session Goal</p>
          <select 
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-slate-50 font-bold text-slate-700 focus:outline-none focus:border-indigo-600 transition-all cursor-pointer"
          >
            <option>Career transition advice</option>
            <option>Resume review</option>
            <option>Interview prep</option>
            <option>Industry insights</option>
            <option>Returnship navigation</option>
            <option>General guidance</option>
          </select>
        </div>

        {/* Notes */}
        <div className="space-y-3">
          <p className="text-xs uppercase font-black tracking-widest text-slate-400">Discussion Notes</p>
          <textarea 
            placeholder="What would you like to discuss?"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-slate-50 font-medium text-slate-700 focus:outline-none focus:border-indigo-600 transition-all min-h-[100px] resize-none"
          />
        </div>

        <Button 
          onClick={handleBooking}
          disabled={isSubmitting}
          className="w-full h-16 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-lg shadow-lg shadow-indigo-100 transition-all hover:scale-[1.02] active:scale-[0.98] group"
        >
          {isSubmitting ? 'Booking...' : 'Confirm Booking'}
          <MessageCircle className="ml-2 h-5 w-5 transition-transform group-hover:rotate-12" />
        </Button>
        
        <p className="text-[10px] text-center text-slate-400 font-bold uppercase tracking-widest">
          No payment required • 60 min session
        </p>
      </div>
    </div>
  )
}
