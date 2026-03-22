import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import path from 'path'

// Load environment variables
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../.env.local') })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

const mentors = [
  { full_name: "Ananya Krishnan", industry: "Technology",
    specialisation: "Product Management", 
    years_experience: 12, had_career_break: true,
    returnship_experience: true,
    bio: "Returned to Google after a 2-year break. Now helping other women navigate their comeback.",
    rating: 4.9, session_count: 47,
    availability_slots: ["Mon 10am", "Wed 2pm", "Fri 11am"] },

  { full_name: "Preethi Rajan", industry: "Finance",
    specialisation: "Financial Analysis & Fintech",
    years_experience: 9, had_career_break: true,
    returnship_experience: true,
    bio: "CFO at a Series B startup. Took 18 months off for childcare. Passionate about returnship programs.",
    rating: 4.8, session_count: 31,
    availability_slots: ["Tue 9am", "Thu 3pm"] },

  { full_name: "Meera Sundaram", industry: "Technology",
    specialisation: "Data Science & Analytics",
    years_experience: 8, had_career_break: false,
    returnship_experience: true,
    bio: "Data Science lead at Microsoft. Mentored 20+ women returners through the Microsoft LEAP program.",
    rating: 4.7, session_count: 28,
    availability_slots: ["Mon 2pm", "Wed 10am", "Sat 11am"] },

  { full_name: "Lakshmi Venkatesh", industry: "Marketing",
    specialisation: "Digital Marketing & Brand Strategy",
    years_experience: 11, had_career_break: true,
    returnship_experience: true,
    bio: "VP Marketing at a D2C brand. My 3-year break taught me resilience. Here to help you tell your story.",
    rating: 4.9, session_count: 52,
    availability_slots: ["Tue 11am", "Thu 10am", "Fri 2pm"] },

  { full_name: "Divya Nair", industry: "Technology",
    specialisation: "UX Design & Research",
    years_experience: 7, had_career_break: true,
    returnship_experience: false,
    bio: "Senior UX Designer at Flipkart. Specialise in helping designers rebuild their portfolio after breaks.",
    rating: 4.6, session_count: 19,
    availability_slots: ["Wed 3pm", "Fri 10am"] },

  { full_name: "Shreya Malhotra", industry: "Consulting",
    specialisation: "Management Consulting & Strategy",
    years_experience: 14, had_career_break: false,
    returnship_experience: true,
    bio: "Partner at McKinsey. Champion of return-to-work initiatives. Will help you position your break as an asset.",
    rating: 5.0, session_count: 63,
    availability_slots: ["Mon 11am", "Thu 4pm"] },

  { full_name: "Kavitha Iyer", industry: "Healthcare",
    specialisation: "Healthcare Management & Operations",
    years_experience: 10, had_career_break: true,
    returnship_experience: true,
    bio: "Operations Director at Apollo Hospitals. Returned after eldercare break. Now paying it forward.",
    rating: 4.8, session_count: 24,
    availability_slots: ["Tue 2pm", "Sat 10am"] },

  { full_name: "Rohini Desai", industry: "Technology",
    specialisation: "Software Engineering & Architecture",
    years_experience: 13, had_career_break: true,
    returnship_experience: true,
    bio: "Principal Engineer at Amazon. Took 2 years off, came back stronger. Let me help you do the same.",
    rating: 4.9, session_count: 38,
    availability_slots: ["Mon 3pm", "Wed 11am", "Fri 3pm"] },

  { full_name: "Nandita Sharma", industry: "Education",
    specialisation: "EdTech & Learning Design",
    years_experience: 8, had_career_break: true,
    returnship_experience: false,
    bio: "Head of Learning at BYJU's. Passionate about helping educators transition into corporate roles.",
    rating: 4.5, session_count: 15,
    availability_slots: ["Tue 10am", "Thu 2pm"] },

  { full_name: "Sunita Pillai", industry: "Finance",
    specialisation: "Investment Banking & Capital Markets",
    years_experience: 16, had_career_break: false,
    returnship_experience: true,
    bio: "MD at Goldman Sachs. Built the firm's returnship program from scratch. Here to guide you.",
    rating: 5.0, session_count: 71,
    availability_slots: ["Wed 9am", "Fri 9am"] },

  { full_name: "Aditi Banerjee", industry: "Operations",
    specialisation: "Supply Chain & Operations",
    years_experience: 9, had_career_break: true,
    returnship_experience: true,
    bio: "Supply Chain Director at Tata. Returned after relocation break. Specialise in ops and logistics careers.",
    rating: 4.7, session_count: 22,
    availability_slots: ["Mon 9am", "Thu 11am"] },

  { full_name: "Pooja Agarwal", industry: "Technology",
    specialisation: "AI & Machine Learning",
    years_experience: 6, had_career_break: false,
    returnship_experience: true,
    bio: "ML Engineer at Anthropic. Mentored 15 women into AI careers. Passionate about demystifying tech.",
    rating: 4.8, session_count: 17,
    availability_slots: ["Tue 3pm", "Sat 2pm"] }
]

async function seedMentors() {
  console.log('🌱 Seeding mentors...')

  // Clear existing mentors to avoid duplicates during dev
  const { error: deleteError } = await supabase
    .from('mentors')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')

  if (deleteError) {
    console.error('Error clearing mentors:', deleteError)
  }

  const { data, error } = await supabase
    .from('mentors')
    .insert(mentors)
    .select()

  if (error) {
    console.error('Error seeding mentors:', error)
  } else {
    console.log(`✅ Seeded ${data.length} mentors`)
  }
}

seedMentors()
