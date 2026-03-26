export function scoreUserMessage(
  message: string,
  stage: string,
  marketData: { min: number, max: number, median: number }
): {
  score: number,
  feedback: string[],
  flags: string[]
} {
  const lower = message.toLowerCase()
  const feedback: string[] = []
  const flags: string[] = []
  let score = 50

  // Weak phrases that hurt negotiation
  const weakPhrases = [
    "i need", "i just want", "i really need",
    "i'm flexible on everything", "whatever you think",
    "i'm sorry", "i apologize", "i know it's a lot",
    "i understand if you can't", "beggars can't be choosers",
    "i'll take anything", "i'm desperate"
  ]
  const weakCount = weakPhrases.filter(p => 
    lower.includes(p)
  ).length
  if (weakCount > 0) {
    score -= 20
    flags.push("weak_language")
    feedback.push(
      "Avoid apologetic language. You are negotiating, " +
      "not begging. Replace 'I need' with 'I'm looking for'."
    )
  }

  // Strong negotiation phrases
  const strongPhrases = [
    "based on my research", "market data",
    "my experience", "value i bring",
    "i've done research", "industry standard",
    "comparable roles", "my skills",
    "looking for", "i'm targeting"
  ]
  const strongCount = strongPhrases.filter(p => 
    lower.includes(p)
  ).length
  if (strongCount >= 2) {
    score += 20
    feedback.push(
      "Excellent — you backed your ask with data."
    )
  }

  // Check if user anchored above median (good strategy)
  const numbers = message.match(/[\d,]+/g)
  if (numbers && stage === "anchor") {
    const userNumber = parseInt(
      numbers[0].replace(/,/g, "")
    )
    if (userNumber > marketData.median) {
      score += 15
      feedback.push(
        "Smart anchoring above the median. " +
        "This gives you room to negotiate down."
      )
    } else if (userNumber < marketData.median) {
      score -= 15
      flags.push("anchored_low")
      feedback.push(
        "You anchored below market median. " +
        "Always anchor at or above median."
      )
    }
  }

  // Silence/acceptance too quickly
  if (stage === "counter" && (
    lower.includes("that works") ||
    lower.includes("i'll accept") ||
    lower.includes("sounds good") ||
    lower.includes("okay i'll take it")
  )) {
    score -= 25
    flags.push("accepted_too_quickly")
    feedback.push(
      "Never accept the first counter without " +
      "negotiating further. Always ask for something."
    )
  }

  // Benefits negotiation (good move when salary stuck)
  if (
    lower.includes("bonus") ||
    lower.includes("equity") ||
    lower.includes("stock") ||
    lower.includes("remote") ||
    lower.includes("flexible") ||
    lower.includes("extra leave") ||
    lower.includes("joining bonus")
  ) {
    score += 15
    feedback.push(
      "Smart — you expanded the negotiation " +
      "beyond just base salary."
    )
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    feedback,
    flags
  }
}
