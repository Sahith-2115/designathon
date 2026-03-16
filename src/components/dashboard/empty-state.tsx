import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { LucideIcon, Plus } from 'lucide-react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  actionLabel?: string
  actionHref?: string
}

export function EmptyState({ 
  icon: Icon, 
  title, 
  description, 
  actionLabel, 
  actionHref 
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-[2.5rem] space-y-6">
      <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center text-slate-300 shadow-sm border border-slate-100">
        <Icon className="h-10 w-10" />
      </div>
      
      <div className="space-y-2 max-w-sm mx-auto">
        <h3 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h3>
        <p className="text-slate-500 font-medium leading-relaxed">
          {description}
        </p>
      </div>

      {actionLabel && actionHref && (
        <Link href={actionHref}>
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-12 px-8 rounded-2xl shadow-xl shadow-indigo-100 flex items-center gap-2">
            <Plus className="h-4 w-4" />
            {actionLabel}
          </Button>
        </Link>
      )}
    </div>
  )
}
