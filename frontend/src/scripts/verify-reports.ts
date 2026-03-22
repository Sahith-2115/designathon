import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function verifyReports() {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .limit(1)
    .single()

  if (!profile?.id) {
    console.log("No user found.")
    return
  }

  console.log(`Verifying reports for User ID: ${profile.id}\n`)

  const { data: reports, error } = await supabase
    .from("skill_gap_reports")
    .select("id, overall_score, generated_at")
    .eq("user_id", profile.id)
    .order("generated_at", { ascending: false })

  if (error) {
    console.error("Query failed:", error)
    return
  }

  console.log(`=== GAP REPORTS DB CHECK (Total: ${reports?.length}) ===`)
  reports?.forEach(r => {
      console.log(`- Score: ${r.overall_score} (Generated: ${r.generated_at})`)
  })
}

verifyReports()
