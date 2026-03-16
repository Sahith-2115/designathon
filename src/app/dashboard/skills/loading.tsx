import { Skeleton } from "@/components/ui/skeleton"

export default function SkillsLoading() {
  return (
    <div className="p-8 space-y-10 max-w-7xl mx-auto">
      <div className="space-y-2 text-center max-w-2xl mx-auto">
        <Skeleton className="h-10 w-full rounded-xl mx-auto" />
        <Skeleton className="h-5 w-3/4 rounded-lg mx-auto" />
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <Skeleton className="h-[400px] rounded-3xl" />
        <div className="space-y-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  )
}
