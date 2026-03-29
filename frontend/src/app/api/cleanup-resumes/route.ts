import { createClient } from "@supabase/supabase-js"

export async function GET(request: Request) {
  // Verify this is called by a cron job with a secret key, not publicly accessible
  const authHeader = request.headers.get("authorization")
  if (authHeader !== `Bearer ${process.env.CLEANUP_SECRET}`) {
    return new Response("Unauthorized", { status: 401 })
  }

  try {
    const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
    
    // List all files in resumes bucket
    const { data: files } = await supabase
      .storage
      .from("resumes")
      .list("", { limit: 100 })

    // Delete files older than 24 hours
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000)
    const toDelete = files?.filter(f => {
      if (!f.created_at) return false
      return new Date(f.created_at) < cutoff
    }).map(f => f.name) || []

    if (toDelete.length > 0) {
      await supabase.storage
        .from("resumes")
        .remove(toDelete)
      
      console.log(`Cleaned up ${toDelete.length} orphaned resume files`)
    }

    return Response.json({ 
      deleted: toDelete.length 
    })
  } catch (err) {
    console.error('[cleanup-resumes] error:', err)
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    )
  }
}
