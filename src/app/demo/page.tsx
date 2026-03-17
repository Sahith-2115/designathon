"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Sparkles, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function DemoPage() {
  const router = useRouter()
  const supabase = createClient()
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [message, setMessage] = useState("Preparing your demo environment...")

  useEffect(() => {
    async function startDemo() {
      setStatus("loading")
      try {
        // Force sign in with demo credentials
        const { error } = await supabase.auth.signInWithPassword({
          email: "demo@reentry.app",
          password: "Demo@1234"
        })

        if (error) {
           console.error("Demo login error:", error)
           setStatus("error")
           setMessage("Could not sign in to the demo account. Please check the credentials.")
           toast.error("Demo login failed")
           return
        }

        setMessage("Success! Welcome to the ReEntry Demo.")
        setStatus("success")
        
        // Brief delay for visual feedback then redirect
        setTimeout(() => {
            router.push("/dashboard")
        }, 1500)

      } catch (err) {
        console.error("Demo setup error:", err)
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
           <div className="flex flex-col items-center gap-4">
             <div className="flex justify-center">
               <Loader2 className="h-8 w-8 text-indigo-600 animate-spin" />
             </div>
             <p className="text-sm font-bold text-indigo-600 animate-pulse uppercase tracking-widest">Loading demo...</p>
           </div>
        )}

        {status === "success" && (
          <div className="flex justify-center">
             <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
               <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
               </svg>
             </div>
          </div>
        )}

        {status === "error" && (
          <div className="pt-4">
             <button 
                onClick={() => router.push("/login")}
                className="h-14 w-full bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl shadow-xl transition-all"
              >
                Return to Login
              </button>
          </div>
        )}
      </div>
    </div>
  )
}
