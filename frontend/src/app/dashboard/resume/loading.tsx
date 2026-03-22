export default function ResumeLoading() {
    return (
        <div className="min-h-screen space-y-8 p-6 md:p-8 animate-pulse">
            <div className="h-9 w-72 bg-slate-200 rounded-xl" />
            <div className="h-5 w-96 bg-slate-100 rounded-lg" />
            <div className="h-64 w-full bg-slate-100 rounded-3xl" />
            <div className="grid grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-24 bg-slate-100 rounded-2xl" />
                ))}
            </div>
        </div>
    )
}
