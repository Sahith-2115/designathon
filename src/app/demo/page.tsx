"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Sparkles, Loader2, ArrowRight } from "lucide-react"
import { toast } from "sonner"

export default function DemoPage() {
  const router = useRouter()
  const supabase = createClient()
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle")
  const [message, setMessage] = useState("Preparing your demo environment...")

  useEffect(() => {
    async function startDemo() {
      setStatus("loading")
      try {
        // Find a user to log in as (usually the one we just seeded)
        // For a hackathon demo, we'll try to sign in with a known demo account or just the first user
        // Since we can't easily 'bypass' auth without a password or magic link, 
        // we'll try to find if there's an existing session first
        const { data: { session } } = await supabase.auth.getSession()
        
        if (session) {
          setMessage("Session found! Redirecting to dashboard...")
          setTimeout(() => router.push("/dashboard"), 1000)
          return
        }

        setMessage("No active session. Please log in with the demo credentials.")
        setStatus("idle")
      } catch (err) {
        setStatus("error")
        setMessage("Oops! Something went wrong setting up the demo.")
      }
    }

    startDemo()
  }, [router, supabase])

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-6 bg-gradient-to-br from-white to-indigo-50/30">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl p-10 text-center space-y-8 animate-fade-in">
        <div className="w-20 h-20 bg-amber-50 rounded-3xl flex items-center justify-center text-amber-500 mx-auto animate-pulse">
          <Sparkles className="h-10 w-10" />
        </div>

        <div className="space-y-4">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Demo Mode</h1>
          <p className="text-slate-500 font-medium leading-relaxed">
            {message}
          </p>
        </div>

        {status === "loading" && (
           <div className="flex justify-center">
             <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
           </div>
        )}

        {status === "idle" && (
          <div className="pt-4 flex flex-col gap-3">
             <Button 
               onClick={() => router.push("/login")}
               className="h-14 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl shadow-xl shadow-indigo-100 group"
             >
               Go to Login
               <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
             </Button>
             <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Use demo@reentry.com / reentry123</p>
          </div>
        )}

        {status === "error" && (
          <Button 
            onClick={() => window.location.reload()}
            variant="outline"
            className="h-14 w-full rounded-2xl border-slate-200 text-slate-600 font-bold"
          >
            Retry Demo Setup
          </Button>
        )}
      </div>
    </div>
  )
}
