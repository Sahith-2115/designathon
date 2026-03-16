import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Home, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
      <div className="max-w-md w-full space-y-8">
        <div className="relative">
          <h1 className="text-[12rem] font-black leading-none text-indigo-100 select-none">404</h1>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-4xl font-black text-slate-900 tracking-tight">Oops! Page Lost.</span>
          </div>
        </div>
        
        <p className="text-slate-500 font-medium text-lg leading-relaxed">
          The page you're looking for doesn't exist or has been moved. Let's get you back on track with your career journey.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link href="/dashboard" className="w-full sm:w-auto">
            <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-14 px-8 rounded-2xl shadow-xl shadow-indigo-100 flex items-center gap-2">
              <Home className="h-5 w-5" />
              Go to Dashboard
            </Button>
          </Link>
          <Link href="/" className="w-full sm:w-auto">
             <Button variant="outline" className="w-full h-14 px-8 rounded-2xl border-slate-200 text-slate-600 font-bold flex items-center gap-2">
               <ArrowLeft className="h-5 w-5" />
               Back Home
             </Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
