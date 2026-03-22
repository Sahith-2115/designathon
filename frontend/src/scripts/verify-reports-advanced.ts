import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function verifyDetailedReports() {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .limit(1)
    .single()

  const { data: reports } = await supabase
    .from("skill_gap_reports")
    .select("*")
    .eq("user_id", profile!.id)
    .order("generated_at", { ascending: false })
    .limit(1)

  console.log("=== LATEST REPORT PAYLOAD ===")
  console.log(JSON.stringify(reports?.[0], null, 2))
}

verifyDetailedReports()
