import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function verifySkills() {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .limit(1)
    .single()

  if (!profile?.id) {
    console.log("No user found.")
    return
  }

  console.log(`Verifying skills for User ID: ${profile.id}\n`)

  const { data: skills, error } = await supabase
    .from("skills_inventory")
    .select("id, skill_name, embedding")
    .eq("user_id", profile.id)

  if (error) {
    console.error("Query failed:", error)
    return
  }

  console.log("=== SKILLS INVENTORY DB CHECK ===")
  skills?.forEach(s => {
      console.log(`- ${s.skill_name}: saved = ${s.embedding !== null}`)
  })
}

verifySkills()
