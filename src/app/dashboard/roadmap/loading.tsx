import { Skeleton } from "@/components/ui/skeleton"

export default function RoadmapLoading() {
  return (
    <div className="p-8 space-y-12 max-w-7xl mx-auto">
      <div className="space-y-4">
        <Skeleton className="h-12 w-80 rounded-xl" />
        <Skeleton className="h-4 w-full rounded-full" />
      </div>

      <div className="space-y-8">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="space-y-4">
            <Skeleton className="h-8 w-32 rounded-lg" />
            <Skeleton className="h-32 w-full rounded-3xl" />
          </div>
        ))}
      </div>
    </div>
  )
}
