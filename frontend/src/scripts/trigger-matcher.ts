import { createClient } from "@supabase/supabase-js"
import { Inngest } from "inngest"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)
const inngest = new Inngest({ 
  id: "reentry",
  eventKey: process.env.INNGEST_EVENT_KEY 
})

async function triggerMatcher() {
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .limit(1)
    .single()

  if (!profile?.id) {
    console.log("No profile found to trigger.")
    return
  }
  
  console.log(`Triggering 'profile.created' for User: ${profile.id}`)
  
  await inngest.send({
    name: "profile.created",
    data: { user_id: profile.id }
  })
  
  console.log("Event dispatched successfully.")
}

triggerMatcher()
