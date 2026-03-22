import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const supabase = createClient(supabaseUrl, supabaseServiceKey)

const DEMO_USER_ID = "a7d605a1-cfc2-440a-9c2f-71585b902142"

async function seedDemoData() {
  console.log('🚀 Seeding demo data...')

  const userId = DEMO_USER_ID
  console.log(`👤 Seeding data for user ID: ${userId}`)

  // 2. Update Profile
  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: "Priya Sharma",
      last_role: "Senior Product Manager",
      industry: "Technology",
      years_experience: "8-12 years",
      break_duration: "1-2 years",
      break_reason: "Childcare/Parental responsibilities",
      target_role: "Product Manager",
      work_preference: "Hybrid"
    })
    .eq('id', userId)

  if (profileError) console.error('Error updating profile:', profileError)

  // ... (skills inventory section remains same)

  // 5. Seed Progress Snapshots
  const today = new Date()
  const snapshots = [
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 7).toISOString().split('T')[0], overall_readiness: 45, confidence_score: 40 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 6).toISOString().split('T')[0], overall_readiness: 52, confidence_score: 48 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 5).toISOString().split('T')[0], overall_readiness: 58, confidence_score: 55 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 4).toISOString().split('T')[0], overall_readiness: 61, confidence_score: 60 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 3).toISOString().split('T')[0], overall_readiness: 65, confidence_score: 65 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 2).toISOString().split('T')[0], overall_readiness: 68, confidence_score: 70 },
    { snapshot_date: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000 * 1).toISOString().split('T')[0], overall_readiness: 71, confidence_score: 72 },
    { snapshot_date: today.toISOString().split('T')[0], overall_readiness: 73, confidence_score: 75 }
  ].map(s => ({ ...s, user_id: userId }))

  await supabase.from('progress_snapshots').delete().eq('user_id', userId)
  const { error: snapshotError } = await supabase.from('progress_snapshots').insert(snapshots)
  if (snapshotError) console.error('Error seeding snapshots:', snapshotError)

  // 6. Seed Readiness Assessment
  const assessment = {
    user_id: userId,
    confidence_score: 75,
    workplace_anxiety_score: 65,
    identity_score: 70,
    overall_readiness: 73
  }

  await supabase.from('readiness_assessments').delete().eq('user_id', userId)
  const { error: assessmentError } = await supabase.from('readiness_assessments').insert(assessment)
  if (assessmentError) console.error('Error seeding assessment:', assessmentError)

  console.log('✅ Demo data seeded successfully!')
}

seedDemoData().catch(console.error)
