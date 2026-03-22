'use client'

import { useState } from 'react'
import { CheckCircle2, Circle, Clock, ExternalLink, PlayCircle } from 'lucide-react'
import { updateWeekStatus } from '@/app/actions/roadmap'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'

interface WeekCardProps {
  item: {
    id: string
    week_number: number | null
    skill_focus: string
    course_title: string
    course_url: string
    estimated_hours: number
    action_type: string
    status: string
  }
}

export function WeekCard({ item }: WeekCardProps) {
  const [status, setStatus] = useState(item.status)
  const [loading, setLoading] = useState(false)

  const handleStatusUpdate = async () => {
    setLoading(true)
    try {
      const nextStatus = status === 'pending' ? 'in_progress' : 'completed'
      await updateWeekStatus(item.id, nextStatus)
      setStatus(nextStatus)
      toast.success(`Week ${item.week_number} updated to ${nextStatus.replace('_', ' ')}`)
    } catch (error) {
      toast.error('Failed to update status')
    } finally {
      setLoading(false)
    }
  }

  const getActionBadgeColor = (type: string) => {
    switch (type) {
      case 'course': return 'bg-blue-500/10 text-blue-500 border-blue-500/20'
      case 'networking': return 'bg-purple-500/10 text-purple-500 border-purple-500/20'
      case 'confidence': return 'bg-pink-500/10 text-pink-500 border-pink-500/20'
      case 'application': return 'bg-green-500/10 text-green-500 border-green-500/20'
      default: return 'bg-gray-500/10 text-gray-500'
    }
  }

  return (
    <div 
      className={cn(
        "group relative flex gap-6 pb-12 last:pb-0 transition-all duration-300",
        status === 'completed' ? "opacity-90" : "opacity-100"
      )}
    >
      {/* Timeline Indicator */}
      <div className="relative flex flex-col items-center">
        <div 
          className={cn(
            "z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 bg-background transition-colors duration-300",
            status === 'completed' ? "border-green-500 bg-green-500 text-white" : 
            status === 'in_progress' ? "border-blue-500 text-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.5)]" : 
            "border-muted text-muted-foreground"
          )}
        >
          {status === 'completed' ? (
            <CheckCircle2 className="h-6 w-6" />
          ) : (
            <span className="text-sm font-bold">{item.week_number || '+'}</span>
          )}
        </div>
        {/* Connector Line */}
        <div className="absolute top-10 h-full w-[2px] bg-muted group-last:hidden" />
      </div>

      {/* Content Card */}
      <div 
        className={cn(
          "flex-1 rounded-2xl border bg-card p-6 shadow-sm transition-all duration-300 hover:shadow-md",
          status === 'completed' ? "bg-green-500/[0.02] border-green-500/20" : 
          status === 'in_progress' ? "border-blue-500/30 ring-1 ring-blue-500/10" : 
          "hover:border-primary/20",
          "glassmorphism" // Assuming a glassmorphism utility exists or will be added
        )}
      >
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {item.week_number ? `Week ${item.week_number}` : 'Extra Practice'}
              </span>
              <Badge variant="outline" className={cn("text-[10px] py-0", getActionBadgeColor(item.action_type))}>
                {item.action_type}
              </Badge>
            </div>
            <h3 className="text-xl font-bold tracking-tight">{item.skill_focus}</h3>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground bg-muted/50 px-2.5 py-1 rounded-full">
              <Clock className="h-3.5 w-3.5" />
              <span>{item.estimated_hours} hrs</span>
            </div>
          </div>
        </div>

        <p className="text-muted-foreground mb-6 leading-relaxed">
          {item.course_title}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-muted/50">
          {item.course_url ? (
            <a 
              href={item.course_url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-500 hover:text-blue-600 transition-colors"
            >
              Start Learning
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {status === 'pending' && (
              <Button 
                size="sm" 
                variant="outline" 
                onClick={handleStatusUpdate}
                disabled={loading}
                className="hover:bg-blue-500 hover:text-white transition-all"
              >
                {loading ? "..." : "Mark as Started"}
              </Button>
            )}
            {status === 'in_progress' && (
              <Button 
                size="sm" 
                onClick={handleStatusUpdate}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20"
              >
                {loading ? "..." : "Mark as Complete"}
              </Button>
            )}
            {status === 'completed' && (
              <div className="flex items-center gap-2 text-green-500 font-medium text-sm">
                <CheckCircle2 className="h-4 w-4" />
                Done
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
