"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { cancelSession } from "@/app/actions/mentorship"
import { Button } from "@/components/ui/button"
import { XCircle } from "lucide-react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

export function CancelSessionButton({ 
  sessionId 
}: { 
  sessionId: string 
}) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleCancel() {
    setLoading(true)
    try {
      const result = await cancelSession(sessionId)
      if (result.success) {
        toast.success("Session cancelled successfully")
        router.refresh()
      } else {
        toast.error("Failed to cancel session")
      }
    } catch (err: any) {
      toast.error("Error: " + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm"
          className="text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl font-bold gap-2 transition-colors"
          disabled={loading}
        >
          <XCircle className="h-4 w-4" />
          {loading ? "Cancelling..." : "Cancel"}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="rounded-3xl border-2 border-slate-100 shadow-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-2xl font-black tracking-tight">Cancel this session?</AlertDialogTitle>
          <AlertDialogDescription className="text-slate-600 font-medium">
            This will cancel your mentorship session. You can always book another slot with this mentor later.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3">
          <AlertDialogCancel className="rounded-2xl border-2 border-slate-100 font-bold hover:bg-slate-50 transition-all">
            Keep Session
          </AlertDialogCancel>
          <AlertDialogAction 
            onClick={handleCancel}
            disabled={loading}
            className="rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold shadow-lg shadow-red-100 transition-all"
          >
            {loading ? "Cancelling..." : "Yes, Cancel"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
