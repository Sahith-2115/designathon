import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowRight, CheckCircle2, Star, Users, 
  Target, Zap, Shield, Sparkles, Layout,
  MessageCircle, BarChart3, Globe
} from 'lucide-react'

import { Logo } from '@/components/shared/logo'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-100 selection:text-indigo-900 overflow-x-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Logo size="lg" />
          </Link>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-bold text-slate-500">
            <a href="#features" className="hover:text-indigo-600 transition-colors">How it Works</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">For Employers</a>
            <Link href="/login" className="hover:text-indigo-600 transition-colors">Login</Link>
          </div>

          <div className="flex items-center gap-4">
            <Link href="/demo">
               <Button variant="ghost" className="hidden sm:flex font-bold text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-xl">Try Demo</Button>
            </Link>
            <Link href="/signup">
              <Button className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold h-11 px-6 rounded-xl shadow-lg shadow-indigo-100">
                Get Started
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-32 px-6 overflow-hidden">
        {/* Animated Background Shapes */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-20 left-10 w-64 h-64 bg-indigo-100/40 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-10 right-10 w-96 h-96 bg-blue-100/30 rounded-full blur-3xl animate-pulse delay-700" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-slate-50/50 rounded-full blur-[120px]" />
        </div>

        <div className="max-w-7xl mx-auto text-center relative z-10 space-y-12">
          <div className="space-y-6 max-w-4xl mx-auto">
            <Badge className="bg-indigo-50 text-indigo-700 border-indigo-100 px-4 py-1.5 rounded-full text-sm font-bold animate-fade-in">
               ✨ Built for Women Professionals
            </Badge>
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter leading-[0.9] text-slate-900">
              Your Career <span className="text-indigo-600">Comeback</span> <br />Starts Here
            </h1>
            <p className="text-xl md:text-2xl text-slate-500 font-medium max-w-2xl mx-auto leading-relaxed">
              AI-powered platform helping women return to the workforce with confidence, data-backed skills, and the right opportunities.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link href="/signup">
              <Button className="h-16 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xl shadow-2xl shadow-indigo-200 transition-all hover:scale-105 active:scale-95 group">
                Get Started Free
                <ArrowRight className="ml-2 h-6 w-6 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" className="h-16 px-10 rounded-2xl border-slate-200 text-slate-600 font-bold text-xl hover:bg-slate-50 shadow-sm">
                See How It Works
              </Button>
            </a>
          </div>

          {/* Mock Dashboard Preview */}
          <div className="pt-20 max-w-5xl mx-auto animate-float">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.1)] overflow-hidden">
               <div className="h-12 bg-slate-50 border-b flex items-center px-6 gap-2">
                 <div className="flex gap-1.5">
                   <div className="w-3 h-3 rounded-full bg-red-200" />
                   <div className="w-3 h-3 rounded-full bg-amber-200" />
                   <div className="w-3 h-3 rounded-full bg-emerald-200" />
                 </div>
                 <div className="h-6 w-64 bg-slate-100 rounded-md mx-auto" />
               </div>
               <div className="p-6 grid grid-cols-12 gap-6 bg-white min-h-[400px]">
                  {/* Sidebar Mock */}
                  <div className="col-span-3 space-y-4 border-r border-slate-50 pr-4">
                     <div className="h-6 w-full bg-indigo-600 rounded-lg flex items-center px-3 gap-2">
                       <Layout className="w-3 h-3 text-white/80" />
                       <div className="h-2 w-16 bg-white/30 rounded" />
                     </div>
                     <div className="space-y-1.5 pt-2">
                       {['Overview', 'Skills', 'Roadmap', 'Jobs', 'Mentors'].map((item, i) => (
                         <div key={i} className="flex items-center gap-2 px-3 py-1.5">
                           <div className="w-2 h-2 rounded-full bg-slate-200" />
                           <span className="text-[10px] font-bold text-slate-400">{item}</span>
                         </div>
                       ))}
                     </div>
                  </div>
                  {/* Content Mock */}
                  <div className="col-span-9 space-y-6">
                     <div className="flex justify-between items-center">
                       <h4 className="text-sm font-black text-slate-900">Dashboard</h4>
                       <div className="flex items-center gap-2 px-2 py-1 bg-indigo-50 border border-indigo-100 rounded-lg">
                         <Sparkles className="w-3 h-3 text-indigo-600" />
                         <span className="text-[10px] font-bold text-indigo-700">73 Readiness Score</span>
                       </div>
                     </div>
                     
                     <div className="grid grid-cols-3 gap-3">
                        <div className="bg-indigo-600 p-3 rounded-xl text-white shadow-lg shadow-indigo-100">
                          <p className="text-[9px] font-bold opacity-80 uppercase tracking-wider">Readiness</p>
                          <p className="text-xl font-black mt-1">73</p>
                        </div>
                        <div className="bg-blue-500 p-3 rounded-xl text-white shadow-lg shadow-blue-100">
                          <p className="text-[9px] font-bold opacity-80 uppercase tracking-wider">Progress</p>
                          <p className="text-xl font-black mt-1">8/10</p>
                        </div>
                        <div className="bg-emerald-500 p-3 rounded-xl text-white shadow-lg shadow-emerald-100">
                          <p className="text-[9px] font-bold opacity-80 uppercase tracking-wider">Matches</p>
                          <p className="text-xl font-black mt-1">12</p>
                        </div>
                     </div>

                     {/* Fake Chart Area */}
                     <div className="relative h-24 bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden p-4">
                        <div className="absolute bottom-4 left-4 right-4 h-[2px] bg-indigo-100" />
                        <svg className="absolute bottom-4 left-4 right-4 h-16 w-full overflow-visible" preserveAspectRatio="none">
                          <path 
                            d="M0 60 L40 45 L80 50 L120 20 L160 25 L200 5 L240 10 L280 0" 
                            fill="none" 
                            stroke="url(#sparkline)" 
                            strokeWidth="3" 
                            strokeLinecap="round" 
                            strokeLinejoin="round"
                            className="w-full"
                          />
                          <defs>
                            <linearGradient id="sparkline" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#818cf8" />
                              <stop offset="100%" stopColor="#4f46e5" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="flex justify-between mt-auto">
                          <div className="h-2 w-8 bg-slate-200 rounded" />
                          <div className="h-2 w-8 bg-slate-200 rounded" />
                        </div>
                     </div>

                     <div className="flex gap-2">
                        <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[9px] font-bold rounded-md border border-emerald-100">Stakeholder Mgt ✓</span>
                        <span className="px-2 py-1 bg-amber-50 text-amber-700 text-[9px] font-bold rounded-md border border-amber-100">Data Analytics ⚠</span>
                        <span className="px-2 py-1 bg-amber-50 text-amber-700 text-[9px] font-bold rounded-md border border-amber-100">SQL ⚠</span>
                     </div>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <section className="bg-slate-900 py-16 text-white border-y border-white/5">
        <div className="max-w-7xl mx-auto px-6 grid md:grid-cols-4 gap-12 text-center">
          <Stat value="2,400+" label="Women Relaunched" />
          <Stat value="94%" label="Job Match Accuracy" />
          <Stat value="6 Weeks" label="Avg. to First Interview" />
          <Stat value="3.2x" label="Faster Re-Entry" />
        </div>
      </section>

      {/* How It Works */}
      <section id="features" className="pt-[188px] pb-32 px-6 bg-slate-50 scroll-mt-20">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">How It Works</h2>
            <p className="text-lg text-slate-500 font-medium">Your path from career break to career peak in 5 simple steps</p>
          </div>

          <div className="grid md:grid-cols-5 gap-8 mt-4">
             <Step num="1" icon={<Users className="h-6 w-6" />} title="Build Profile" desc="Reframe your break as experience" />
             <Step num="2" icon={<Target className="h-6 w-6" />} title="AI Gap Analysis" desc="Market-aligned skill mapping" />
             <Step num="3" icon={<Zap className="h-6 w-6" />} title="Follow Roadmap" desc="Personalised learning plan" />
             <Step num="4" icon={<Layout className="h-6 w-6" />} title="Match Jobs" desc="Proprietary scoring system" />
             <Step num="5" icon={<MessageCircle className="h-6 w-6" />} title="Connect Mentors" desc="Support from women who get it" />
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="py-32 px-6">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 tracking-tight">Powerful Tools for Your Journey</h2>
            <p className="text-lg text-slate-500 font-medium">Built with cutting-edge AI to eliminate the 'Career Break' stigma</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard 
              icon={<Sparkles className="text-indigo-600" />} 
              title="Career Gap Translator" 
              desc="We reframe your motherhood or caregiving break as high-value professional experience." 
            />
            <FeatureCard 
              icon={<BarChart3 className="text-blue-600" />} 
              title="Skill Gap Analysis" 
              desc="Deep AI analysis compares your current skills against thousands of live job descriptions." 
            />
            <FeatureCard 
              icon={<Target className="text-emerald-600" />} 
              title="Personalised Roadmap" 
              desc="A week-by-week upskilling plan that bridges the gap between you and your dream role." 
            />
            <FeatureCard 
              icon={<Shield className="text-amber-600" />} 
              title="Smart Job Matching" 
              desc="Jobs scored not just by skill fit, but by how returner-friendly the employer culture is." 
            />
            <FeatureCard 
              icon={<Users className="text-pink-600" />} 
              title="Mentor Network" 
              desc="1:1 access to senior women leaders who have successfully navigated career re-entry." 
            />
            <FeatureCard 
              icon={<Globe className="text-indigo-600" />} 
              title="Confidence Tracker" 
              desc="Watch your readiness score climb as you complete milestones and mock assessments." 
            />
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-32 px-6 bg-indigo-600 text-white rounded-[4rem] mx-4 md:mx-10 my-10 overflow-hidden relative">
        <div className="absolute top-0 right-0 p-20 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
        <div className="max-w-7xl mx-auto space-y-16 relative z-10">
          <div className="text-center">
            <h2 className="text-4xl md:text-5xl font-black tracking-tight">Real Success Stories</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
             <Testimonial 
                quote="After 2 years away for childcare, ReEntry helped me land a PM role at a top startup in 8 weeks."
                author="Priya S."
                role="Product Manager @ Flipkart"
             />
             <Testimonial 
                quote="The Career Gap Translator made me realise I had far more relevant skills than I thought."
                author="Meera K."
                role="Data Analyst @ Swiggy"
             />
             <Testimonial 
                quote="My mentor helped me nail the 'explain your gap' question with complete confidence."
                author="Divya R."
                role="UX Designer @ Razorpay"
             />
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-40 px-6 text-center space-y-10">
        <div className="space-y-4">
          <h2 className="text-5xl md:text-7xl font-black text-slate-900 tracking-tighter">Ready to Relaunch?</h2>
          <p className="text-2xl text-slate-500 font-medium max-w-2xl mx-auto">
            Join 2,400+ women who have already taken the first step toward their career comeback.
          </p>
        </div>
        <Link href="/signup">
          <Button className="h-20 px-12 rounded-[2.5rem] bg-indigo-600 hover:bg-indigo-700 text-white font-black text-2xl shadow-3xl shadow-indigo-100 transition-all hover:scale-105 active:scale-95 group">
            Start Your Journey 
            <ArrowRight className="ml-3 h-8 w-8 transition-transform group-hover:translate-x-2" />
          </Button>
        </Link>
      </section>

      {/* Footer */}
      <footer className="bg-slate-50 pt-20 pb-10 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 border-b border-slate-200 pb-12">
             <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white font-black text-lg">R</div>
                  <span className="text-2xl font-black tracking-tight text-slate-900">ReEntry</span>
                </div>
                <p className="text-slate-500 font-medium max-w-xs leading-relaxed">
                  The #1 platform for women professionals returning to work after a career break.
                </p>
             </div>
             <div className="flex flex-wrap gap-12 text-sm font-bold text-slate-600">
                <div className="space-y-4 flex flex-col">
                  <span className="text-slate-900 uppercase tracking-widest text-[10px]">Product</span>
                  <a href="#" className="hover:text-indigo-600 transition-colors">How it Works</a>
                  <a href="#" className="hover:text-indigo-600 transition-colors">Features</a>
                  <a href="#" className="hover:text-indigo-600 transition-colors">Demo</a>
                </div>
                <div className="space-y-4 flex flex-col">
                  <span className="text-slate-900 uppercase tracking-widest text-[10px]">Company</span>
                  <a href="#" className="hover:text-indigo-600 transition-colors">About Us</a>
                  <a href="#" className="hover:text-indigo-600 transition-colors">For Employers</a>
                  <a href="#" className="hover:text-indigo-600 transition-colors">Privacy Policy</a>
                </div>
             </div>
          </div>
          <div className="text-center text-slate-400 text-sm font-medium">
            © 2026 ReEntry Platform. Built for women returning to work with ♥
          </div>
        </div>
      </footer>

    </div>
  )
}

function Stat({ value, label }: { value: string, label: string }) {
  return (
    <div className="space-y-2">
      <div className="text-4xl md:text-5xl font-black text-indigo-400">{value}</div>
      <div className="text-sm font-bold uppercase tracking-widest text-slate-400">{label}</div>
    </div>
  )
}

function Step({ num, icon, title, desc }: { num: string, icon: any, title: string, desc: string }) {
  return (
    <div className="bg-white p-8 rounded-[2rem] border-2 border-slate-100 hover:border-indigo-200 transition-all hover:shadow-xl hover:shadow-slate-200/50 space-y-6 relative group">
      <div className="absolute -top-4 -left-4 w-10 h-10 bg-indigo-600 text-white flex items-center justify-center rounded-xl font-black text-xl shadow-lg ring-8 ring-slate-50 select-none">
        {num}
      </div>
      <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 transition-transform group-hover:scale-110 group-hover:rotate-6">
        {icon}
      </div>
      <div className="space-y-2">
        <h3 className="font-black text-xl text-slate-900">{title}</h3>
        <p className="text-sm text-slate-500 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  )
}

function FeatureCard({ icon, title, desc }: { icon: any, title: string, desc: string }) {
  return (
    <div className="p-10 rounded-[2.5rem] border border-slate-100 hover:bg-slate-50 transition-all group">
      <div className="h-12 w-12 bg-white rounded-2xl flex items-center justify-center shadow-lg border border-slate-100 mb-8 transition-transform group-hover:scale-110 group-hover:-rotate-3">
        {icon}
      </div>
      <div className="space-y-3">
        <h3 className="text-2xl font-black text-slate-900 tracking-tight">{title}</h3>
        <p className="text-slate-500 font-medium leading-relaxed">{desc}</p>
      </div>
    </div>
  )
}

function Testimonial({ quote, author, role }: { quote: string, author: string, role: string }) {
  return (
    <div className="bg-white/10 backdrop-blur-md p-10 rounded-[2.5rem] border border-white/10 space-y-8 flex flex-col justify-between hover:bg-white/15 transition-all">
      <div className="space-y-4">
        <div className="flex gap-1">
          {[...Array(5)].map((_, i) => (
            <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
          ))}
        </div>
        <p className="text-xl font-bold leading-relaxed italic">"{quote}"</p>
      </div>
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-indigo-500/50 rounded-full flex items-center justify-center font-black text-xl">
          {author[0]}
        </div>
        <div>
          <div className="font-black text-lg">{author}</div>
          <div className="text-indigo-200 text-sm font-bold uppercase tracking-widest">{role}</div>
        </div>
      </div>
    </div>
  )
}
