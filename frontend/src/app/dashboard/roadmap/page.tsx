import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { WeekCard } from '@/components/roadmap/week-card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { 
  BookOpen, 
  Users, 
  Sparkles, 
  Send, 
  ChevronRight, 
  Zap, 
  Calendar,
  AlertCircle
} from 'lucide-react'
import { triggerRoadmapGeneration } from '@/app/actions/roadmap'
import { cn } from '@/lib/utils'

export const dynamic = "force-dynamic"

export default async function RoadmapPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, target_role')
    .eq('id', user.id)
    .single()

  const { data: learningPaths } = await supabase
    .from('learning_paths')
    .select('*')
    .eq('user_id', user.id)
    .order('week_number', { ascending: true })

  if (!learningPaths || learningPaths.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="bg-primary/5 p-6 rounded-full mb-6">
          <Calendar className="h-12 w-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-3">Ready to build your roadmap?</h1>
        <p className="text-muted-foreground max-w-md mb-8">
          We haven't generated your personalized 10-week upskilling plan yet. 
          Tell us about your target role and we'll handle the rest.
        </p>
        <form action={async (_formData: FormData) => {
          "use server"
          await triggerRoadmapGeneration()
        }}>
           <Button size="lg" className="rounded-full px-8 gap-2">
             <Sparkles className="h-4 w-4" />
             Generate My Roadmap
           </Button>
        </form>
      </div>
    )
  }

  const standardPaths = learningPaths.filter(p => p.week_number !== null)
  const extraPaths = learningPaths.filter(p => p.week_number === null)

  const stats = {
    total: standardPaths.length,
    completed: standardPaths.filter(p => p.status === 'completed').length,
    inProgress: standardPaths.filter(p => p.status === 'in_progress').length,
    course: learningPaths.filter(p => p.action_type === 'course').length,
    networking: learningPaths.filter(p => p.action_type === 'networking').length,
    confidence: learningPaths.filter(p => p.action_type === 'confidence').length,
    application: learningPaths.filter(p => p.action_type === 'application').length,
  }

  const completionPercent = Math.round((stats.completed / Math.max(stats.total, 1)) * 100)
  
  // Find current focus
  const currentFocus = learningPaths.find(p => p.status === 'in_progress') || 
                       learningPaths.find(p => p.status === 'pending')

  // Quick wins (<= 2 hours)
  const quickWins = learningPaths.filter(p => p.status !== 'completed' && p.estimated_hours <= 2)

  return (
    <div className="max-w-5xl mx-auto space-y-12 pb-20 px-6">
      {/* Header Section */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold tracking-tight">Your Re-Entry Roadmap</h1>
            <p className="text-muted-foreground text-lg">
              Personalized path to {profile?.target_role || 'your target role'} • 10 Weeks
            </p>
          </div>
          <div className="bg-card border rounded-2xl p-4 flex items-center gap-4 min-w-[240px]">
            <div className="flex-1 space-y-2">
              <div className="flex justify-between text-sm font-medium">
                <span>Total Progress</span>
                <span>{completionPercent}%</span>
              </div>
              <Progress value={completionPercent} className="h-2" />
            </div>
            <div className="text-2xl font-bold text-primary">
                {stats.completed}<span className="text-sm text-muted-foreground font-normal">/{Math.max(stats.total, 10)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard icon={<BookOpen className="h-4 w-4" />} label="Courses" value={stats.course} color="blue" />
          <StatCard icon={<Users className="h-4 w-4" />} label="Networking" value={stats.networking} color="purple" />
          <StatCard icon={<Sparkles className="h-4 w-4" />} label="Confidence" value={stats.confidence} color="pink" />
          <StatCard icon={<Send className="h-4 w-4" />} label="Applications" value={stats.application} color="green" />
        </div>
      </div>

      {/* Weekly Focus Hero */}
      {currentFocus && (
        <div className="relative overflow-hidden rounded-3xl border-2 border-primary/20 bg-gradient-to-br from-primary/[0.05] to-background p-8 md:p-10 shadow-xl shadow-primary/5">
           <div className="absolute top-0 right-0 p-8 text-primary/10">
             <Sparkles className="h-32 w-32 rotate-12" />
           </div>
           
           <div className="relative z-10 grid md:grid-cols-[1fr_2fr] gap-10 items-center">
             <div className="flex flex-col items-center justify-center bg-primary text-primary-foreground rounded-2xl p-8 aspect-square min-w-[160px]">
                <span className="text-sm uppercase font-bold tracking-widest opacity-80 mb-1">Week</span>
                <span className="text-7xl font-black">{currentFocus.week_number}</span>
             </div>
             
             <div className="space-y-6">
               <div className="space-y-2">
                 <Badge className="bg-primary text-primary-foreground px-3 py-1">Current Focus</Badge>
                 <h2 className="text-3xl font-bold tracking-tight">{currentFocus.skill_focus}</h2>
                 <p className="text-muted-foreground text-lg italic">
                   "You're making great progress towards your {profile?.target_role} goal!"
                 </p>
               </div>
               
               <div className="flex flex-wrap gap-4">
                 <div className="flex items-center gap-3 bg-background/80 border p-4 rounded-xl flex-1 backdrop-blur-sm">
                   <div className="bg-blue-500/10 p-2 rounded-lg">
                     <BookOpen className="h-5 w-5 text-blue-500" />
                   </div>
                   <div>
                     <p className="text-sm font-medium">{currentFocus.course_title}</p>
                     <p className="text-xs text-muted-foreground">{currentFocus.estimated_hours} hours estimated</p>
                   </div>
                 </div>
                 
                 <Button className="h-auto py-6 px-10 rounded-2xl text-lg font-bold shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
                    {currentFocus.status === 'in_progress' ? "Continue Learning" : "Start This Week"}
                    <ChevronRight className="ml-2 h-5 w-5" />
                 </Button>
               </div>
             </div>
           </div>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_300px] gap-12">
        {/* Timeline View */}
        <section className="space-y-8">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="text-2xl font-bold tracking-tight">Timeline</h2>
            <div className="h-[1px] flex-1 bg-muted" />
          </div>
          
          <div className="relative pl-2">
            {standardPaths.map((item) => (
              <WeekCard key={item.id} item={item} />
            ))}
          </div>

          {extraPaths.length > 0 && (
            <div className="mt-12 space-y-6 pt-8 border-t border-dashed border-primary/20">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-500/10 rounded-lg">
                    <Sparkles className="h-6 w-6 text-amber-500" />
                </div>
                <div>
                    <h3 className="text-xl font-bold tracking-tight">Extra Practice Items</h3>
                    <p className="text-sm text-muted-foreground">Added from your interview coach and skill gap analysis</p>
                </div>
              </div>
              <div className="relative pl-2 p-6 rounded-3xl bg-amber-50/50 border border-amber-500/10">
                 {extraPaths.map(item => (
                   <WeekCard key={item.id} item={item} />
                 ))}
              </div>
            </div>
          )}
        </section>

        {/* Sidebar / Quick Wins */}
        <aside className="space-y-8">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
               <Zap className="h-5 w-5 text-amber-500" />
               <h2 className="text-xl font-bold">Quick Wins</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Easy, high-impact tasks to build momentum (under 2 hours).
            </p>
            
            <div className="space-y-3">
              {quickWins.length > 0 ? quickWins.slice(0, 4).map((win) => (
                <div key={win.id} className="group p-4 rounded-xl border bg-card hover:border-primary/30 transition-all cursor-pointer">
                  <div className="flex items-start justify-between mb-2">
                    <Badge variant="outline" className="text-[10px] uppercase font-bold tracking-tighter">
                      {win.action_type}
                    </Badge>
                    <span className="text-[10px] font-medium text-muted-foreground">{win.estimated_hours}h</span>
                  </div>
                  <p className="text-sm font-semibold mb-3 leading-tight group-hover:text-primary transition-colors">
                    {win.skill_focus}
                  </p>
                  <Button size="sm" variant="ghost" className="w-full h-8 text-xs justify-between group-hover:bg-primary group-hover:text-white">
                    Start <ChevronRight className="h-3 w-3" />
                  </Button>
                </div>
              )) : (
                <div className="p-8 border-2 border-dashed rounded-xl text-center text-muted-foreground text-sm">
                  All quick wins completed!
                </div>
              )}
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 space-y-4">
             <div className="flex items-center gap-2 text-amber-800">
               <AlertCircle className="h-5 w-5" />
               <h3 className="font-bold">Pro Tip</h3>
             </div>
             <p className="text-sm text-amber-900/70 leading-relaxed">
               Consistency beats intensity. Try to spend just 30 minutes a day on 
               your roadmap to stay on track without burning out.
             </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function StatCard({ icon, label, value, color }: { icon: React.ReactNode, label: string, value: number, color: string }) {
  const colors: Record<string, string> = {
    blue: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    purple: "bg-purple-500/10 text-purple-600 border-purple-500/20",
    pink: "bg-pink-500/10 text-pink-600 border-pink-500/20",
    green: "bg-green-500/10 text-green-600 border-green-500/20",
  }
  
  return (
    <div className={cn("border rounded-2xl p-4 flex flex-col items-center justify-center text-center gap-2 transition-all hover:shadow-md", colors[color])}>
      <div className="p-2 rounded-full bg-background/50 border border-current/10">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-black leading-none">{value}</p>
        <p className="text-[10px] font-bold uppercase tracking-widest mt-1 opacity-70">{label}</p>
      </div>
    </div>
  )
}
