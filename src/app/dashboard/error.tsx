"use client"

import { Button } from "@/components/ui/button"
import { AlertCircle, RefreshCcw } from "lucide-react"

export default function DashboardError({ 
  error, reset 
}: { 
  error: Error & { digest?: string }
  reset: () => void 
}) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center space-y-6">
      <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center text-red-600">
        <AlertCircle className="h-10 w-10" />
      </div>
      
      <div className="space-y-2">
        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Something went wrong</h2>
        <p className="text-slate-500 font-medium max-w-md mx-auto">
          We encountered an error while loading your dashboard data. This might be a temporary connection issue.
        </p>
      </div>

      <div className="flex gap-3">
        <Button 
          onClick={() => reset()}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-12 px-8 rounded-2xl shadow-xl shadow-indigo-100 flex items-center gap-2"
        >
          <RefreshCcw className="h-4 w-4" />
          Try Again
        </Button>
      </div>
      
      {process.env.NODE_ENV === 'development' && (
        <pre className="mt-8 p-4 bg-slate-50 rounded-xl text-left text-xs font-mono text-red-500 max-w-2xl overflow-auto border border-red-100">
          {error.message}
        </pre>
      )}
    </div>
  )
}
