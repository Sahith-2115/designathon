import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const PM_TEMPLATE = [
  { week_number: 1, skill_focus: "Product Strategy Refresh", course_title: "Product Management Fundamentals", course_url: "https://www.coursera.org/learn/uva-darden-foundations-design-thinking", estimated_hours: 4, action_type: "course", status: "completed" },
  { week_number: 2, skill_focus: "Data Analytics for PMs", course_title: "SQL for Data Analysis", course_url: "https://www.udacity.com/course/sql-for-data-analysis--ud198", estimated_hours: 5, action_type: "course", status: "completed" },
  { week_number: 3, skill_focus: "Agile & Scrum Tools", course_title: "Jira Fundamentals Badge", course_url: "https://university.atlassian.com/student/path/815443", estimated_hours: 3, action_type: "course", status: "in_progress" },
  { week_number: 4, skill_focus: "Networking", course_title: "Reconnect with 5 former colleagues on LinkedIn", course_url: "https://linkedin.com", estimated_hours: 2, action_type: "networking", status: "pending" },
  { week_number: 5, skill_focus: "A/B Testing & Experimentation", course_title: "Fundamentals of A/B Testing", course_url: "https://www.udemy.com/course/ab-testing", estimated_hours: 4, action_type: "course", status: "pending" },
  { week_number: 6, skill_focus: "Confidence Building", course_title: "Practice your career break story — record a 2 min video", course_url: "", estimated_hours: 1, action_type: "confidence", status: "pending" },
  { week_number: 7, skill_focus: "Portfolio & Resume", course_title: "Update LinkedIn profile and resume with gap-translated skills", course_url: "https://linkedin.com", estimated_hours: 3, action_type: "confidence", status: "pending" },
  { week_number: 8, skill_focus: "Technical Skills", course_title: "Google Data Analytics Certificate", course_url: "https://www.coursera.org/professional-certificates/google-data-analytics", estimated_hours: 6, action_type: "course", status: "pending" },
  { week_number: 9, skill_focus: "Interview Preparation", course_title: "Practice 10 PM interview questions with STAR method", course_url: "", estimated_hours: 3, action_type: "confidence", status: "pending" },
  { week_number: 10, skill_focus: "Job Applications", course_title: "Apply to 5 returnship-friendly roles", course_url: "", estimated_hours: 4, action_type: "application", status: "pending" }
]

const BACKEND_TEMPLATE = [
  { week_number: 1, skill_focus: "Node.js Deep Dive", course_title: "The Complete Node.js Developer Course", course_url: "https://www.udemy.com/course/the-complete-nodejs-developer-course-2", estimated_hours: 6, action_type: "course", status: "completed" },
  { week_number: 2, skill_focus: "Database Mastery", course_title: "PostgreSQL: Up and Running", course_url: "https://www.oreilly.com/library/view/postgresql-up-and/9781491963401/", estimated_hours: 5, action_type: "course", status: "completed" },
  { week_number: 3, skill_focus: "System Design", course_title: "Grokking the System Design Interview", course_url: "https://www.educative.io/courses/grokking-the-system-design-interview", estimated_hours: 4, action_type: "course", status: "in_progress" },
  { week_number: 4, skill_focus: "Cloud Fundamentals", course_title: "AWS Certified Cloud Practitioner", course_url: "https://explore.skillbuilder.aws/learn/course/external/view/elearning/134/aws-cloud-practitioner-essentials", estimated_hours: 5, action_type: "course", status: "pending" },
  { week_number: 5, skill_focus: "Networking", course_title: "Reach out to 3 Tech Leads in your target industry", course_url: "", estimated_hours: 2, action_type: "networking", status: "pending" },
  { week_number: 6, skill_focus: "Containerization", course_title: "Docker and Kubernetes: The Complete Guide", course_url: "https://www.udemy.com/course/docker-and-kubernetes-the-complete-guide", estimated_hours: 6, action_type: "course", status: "pending" },
  { week_number: 7, skill_focus: "Confidence Building", course_title: "Whiteboard coding practice: 5 LeetCode medium questions", course_url: "", estimated_hours: 4, action_type: "confidence", status: "pending" },
  { week_number: 8, skill_focus: "Portfolio Update", course_title: "Build and deploy a full-stack project to GitHub", course_url: "", estimated_hours: 8, action_type: "confidence", status: "pending" },
  { week_number: 9, skill_focus: "Interview Prep", course_title: "Mock system design interview with a peer", course_url: "", estimated_hours: 2, action_type: "confidence", status: "pending" },
  { week_number: 10, skill_focus: "Job Applications", course_title: "Apply to 3 Backend Developer returnships", course_url: "", estimated_hours: 4, action_type: "application", status: "pending" }
]

const DESIGN_TEMPLATE = [
  { week_number: 1, skill_focus: "Figma Mastery", course_title: "Learn Figma - UI/UX Design Essential Training", course_url: "https://www.udemy.com/course/learn-figma", estimated_hours: 5, action_type: "course", status: "completed" },
  { week_number: 2, skill_focus: "Design Systems", course_title: "Introduction to Design Systems", course_url: "https://www.interaction-design.org/courses/design-systems", estimated_hours: 4, action_type: "course", status: "completed" },
  { week_number: 3, skill_focus: "UX Research Methods", course_title: "Google UX Design Professional Certificate", course_url: "https://www.coursera.org/professional-certificates/google-ux-design", estimated_hours: 6, action_type: "course", status: "in_progress" },
  { week_number: 4, skill_focus: "Networking", course_title: "Attend a virtual UX design meetup", course_url: "", estimated_hours: 2, action_type: "networking", status: "pending" },
  { week_number: 5, skill_focus: "Accessibility in Design", course_title: "Web Accessibility for Developers and Designers", course_url: "https://www.edx.org/course/web-accessibility-for-developers", estimated_hours: 4, action_type: "course", status: "pending" },
  { week_number: 6, skill_focus: "Confidence Building", course_title: "Present a case study to a friend/mentor", course_url: "", estimated_hours: 2, action_type: "confidence", status: "pending" },
  { week_number: 7, skill_focus: "Portfolio Review", course_title: "Update your portfolio with 2 fresh case studies", course_url: "", estimated_hours: 6, action_type: "confidence", status: "pending" },
  { week_number: 8, skill_focus: "Technical Skills", course_title: "Prototyping in Principle and Flinto", course_url: "", estimated_hours: 4, action_type: "course", status: "pending" },
  { week_number: 9, skill_focus: "Interview Prep", course_title: "Practice design exercise/whiteboard challenge", course_url: "", estimated_hours: 3, action_type: "confidence", status: "pending" },
  { week_number: 10, skill_focus: "Job Applications", course_title: "Apply to 5 Product Design roles", course_url: "", estimated_hours: 4, action_type: "application", status: "pending" }
]

const FINANCE_TEMPLATE = [
  { week_number: 1, skill_focus: "Advanced Excel", course_title: "Excel Skills for Business Specialization", course_url: "https://www.coursera.org/specializations/excel", estimated_hours: 5, action_type: "course", status: "completed" },
  { week_number: 2, skill_focus: "Financial Modeling", course_title: "Financial Modeling for Non-Financial Managers", course_url: "https://www.coursera.org/learn/financial-modeling", estimated_hours: 6, action_type: "course", status: "completed" },
  { week_number: 3, skill_focus: "CFA Ethics & Standards", course_title: "CFA Institute Ethical and Professional Standards", course_url: "https://www.cfainstitute.org/en/programs/cfa/curriculum", estimated_hours: 4, action_type: "course", status: "in_progress" },
  { week_number: 4, skill_focus: "Networking", course_title: "Informational interview with a Finance professional", course_url: "", estimated_hours: 2, action_type: "networking", status: "pending" },
  { week_number: 5, skill_focus: "Data Visualization", course_title: "Tableau for Financial Analysis", course_url: "https://www.tableau.com/learn/training/finance", estimated_hours: 5, action_type: "course", status: "pending" },
  { week_number: 6, skill_focus: "Confidence Building", course_title: "Prepare a 5-minute pitch on a recent market trend", course_url: "", estimated_hours: 2, action_type: "confidence", status: "pending" },
  { week_number: 7, skill_focus: "Resume Refresh", course_title: "Highlight quantitative achievements on your resume", course_url: "", estimated_hours: 3, action_type: "confidence", status: "pending" },
  { week_number: 8, skill_focus: "Technical Skills", course_title: "Introduction to Python for Finance", course_url: "https://www.datacamp.com/courses/intro-to-python-for-finance", estimated_hours: 6, action_type: "course", status: "pending" },
  { week_number: 9, skill_focus: "Interview Prep", course_title: "Practice technical finance interview questions", course_url: "", estimated_hours: 4, action_type: "confidence", status: "pending" },
  { week_number: 10, skill_focus: "Job Applications", course_title: "Apply to 3 Finance Analyst returnships", course_url: "", estimated_hours: 4, action_type: "application", status: "pending" }
]

const GENERIC_TEMPLATE = [
  { week_number: 1, skill_focus: "Confidence Building", course_title: "Reclaiming Your Professional Identity", course_url: "", estimated_hours: 3, action_type: "confidence", status: "completed" },
  { week_number: 2, skill_focus: "Tech Foundations", course_title: "Modern Workplace Digitial Literacy", course_url: "", estimated_hours: 4, action_type: "course", status: "completed" },
  { week_number: 3, skill_focus: "Resume Refresh", course_title: "Crafting a Returner Resume that Shines", course_url: "", estimated_hours: 5, action_type: "confidence", status: "in_progress" },
  { week_number: 4, skill_focus: "Networking", course_title: "Building Your Return-to-Work Network", course_url: "", estimated_hours: 3, action_type: "networking", status: "pending" },
  { week_number: 5, skill_focus: "Interviewing", course_title: "Mastering the Career Break Story", course_url: "", estimated_hours: 4, action_type: "confidence", status: "pending" },
  { week_number: 6, skill_focus: "Skill Gap Analysis", course_title: "Identifying and Closing Knowledge Gaps", course_url: "", estimated_hours: 4, action_type: "course", status: "pending" },
  { week_number: 7, skill_focus: "LinkedIn Mastery", course_title: "Optimizing Your Profile for Re-Entry", course_url: "", estimated_hours: 3, action_type: "confidence", status: "pending" },
  { week_number: 8, skill_focus: "Professional Presence", course_title: "Negotiation and Self-Advocacy", course_url: "", estimated_hours: 4, action_type: "confidence", status: "pending" },
  { week_number: 9, skill_focus: "Application Strategy", course_title: "Finding Returner-Friendly Employers", course_url: "", estimated_hours: 4, action_type: "application", status: "pending" },
  { week_number: 10, skill_focus: "Momentum", course_title: "Sustaining Progress and Onboarding Prep", course_url: "", estimated_hours: 3, action_type: "confidence", status: "pending" }
]

async function seedRoadmap() {
  console.log("Fetching users...")
  const { data: users, error: fetchError } = await supabase
    .from("profiles")
    .select("id, target_role, industry")

  if (fetchError) {
    console.error("Error fetching users:", fetchError)
    return
  }

  console.log(`Found ${users?.length} users. Checking roadmaps...`)

  for (const user of users || []) {
    const { count, error: countError } = await supabase
      .from("learning_paths")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)

    if (countError) {
      console.error(`Error checking roadmap for user ${user.id}:`, countError)
      continue
    }

    if (count && count > 0) {
      console.log(`User ${user.id} already has a roadmap. Skipping.`)
      continue
    }

    console.log(`Seeding roadmap for user ${user.id} (${user.target_role})...`)

    let template = GENERIC_TEMPLATE
    const role = user.target_role?.toLowerCase() || ""
    const industry = user.industry?.toLowerCase() || ""

    if (role.includes("product manager")) {
      template = PM_TEMPLATE
    } else if (role.includes("backend") || role.includes("developer") || role.includes("engineer")) {
      template = BACKEND_TEMPLATE
    } else if (role.includes("ux") || role.includes("design")) {
      template = DESIGN_TEMPLATE
    } else if (role.includes("finance") || role.includes("analyst")) {
      template = FINANCE_TEMPLATE
    }

    const rows = template.map(item => ({
      ...item,
      user_id: user.id
    }))

    const { error: insertError } = await supabase
      .from("learning_paths")
      .insert(rows)

    if (insertError) {
      console.error(`Error inserting roadmap for user ${user.id}:`, insertError)
    } else {
      console.log(`✓ Seeded 10 weeks for user ${user.id}`)
    }
  }

  console.log("Seeding complete!")
}

seedRoadmap()
