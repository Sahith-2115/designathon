import { Skeleton } from "@/components/ui/skeleton"

export default function MentorshipLoading() {
  return (
    <div className="p-8 space-y-10 max-w-7xl mx-auto">
      <Skeleton className="h-40 w-full rounded-[2.5rem]" />
      
      <div className="space-y-6">
        <div className="flex gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-24 rounded-full" />
          ))}
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-80 rounded-[2rem]" />
          ))}
        </div>
      </div>
    </div>
  )
}
