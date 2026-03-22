export async function matchMentors(
  userId: string, 
  supabase: any
) {
  const { data: profile } = await supabase
    .from("profiles")
    .select("industry, target_role, break_duration, break_reason")
    .eq("id", userId)
    .single()

  const { data: mentors } = await supabase
    .from("mentors")
    .select("*")

  if (!mentors) return []

  const scored = mentors.map((mentor: any) => {
    let score = 0

    // Industry match (40 points)
    if (mentor.industry === profile?.industry) score += 40
    
    // Had career break themselves (25 points)
    if (mentor.had_career_break) score += 25
    
    // Has returnship experience (20 points)
    if (mentor.returnship_experience) score += 20
    
    // Rating bonus (up to 15 points)
    score += (mentor.rating / 5) * 15

    return { ...mentor, match_score: Math.round(score) }
  })

  return scored
    .sort((a: any, b: any) => b.match_score - a.match_score)
}
