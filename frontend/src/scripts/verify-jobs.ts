import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function verifyJobs() {
  console.log("=== JOBS EMBEDDING DB CHECK ===")

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("title, embedding")

  if (error) {
    console.error("Query failed:", error)
    return
  }

  jobs?.forEach(j => {
      console.log(`- ${j.title}: saved = ${j.embedding !== null}`)
  })
}

verifyJobs()
