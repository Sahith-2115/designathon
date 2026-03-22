// Local scoring engine — zero API calls, runs entirely client-side.

export interface LocalScoreResult {
    score: number
    feedback: string[]
    flags: string[]
    wordCount: number
    hasMetrics: boolean
    hasGapMention: boolean
    hasLearningMention: boolean
    fillerCount: number
}

export function scoreAnswerLocally(answer: string, _question: string): LocalScoreResult {
    const words = answer.trim().split(/\s+/).filter(Boolean)
    const wordCount = words.length
    const feedback: string[] = []
    const flags: string[] = []
    let score = 50

    // ── Length scoring ─────────────────────────────────────────────────────────
    if (wordCount < 30) {
        score -= 20
        flags.push('too_short')
        feedback.push('Answer is too short. Aim for at least 60–100 words for a complete response.')
    } else if (wordCount >= 60 && wordCount <= 200) {
        score += 15
        feedback.push('Good answer length.')
    } else if (wordCount > 300) {
        score -= 10
        flags.push('too_long')
        feedback.push('Answer may be too long. Keep it focused and concise.')
    } else if (wordCount >= 30 && wordCount < 60) {
        score += 5
    }

    // ── Filler words ───────────────────────────────────────────────────────────
    const fillerWords = ['um', 'uh', 'like', 'you know', 'basically', 'literally', 'sort of', 'kind of', 'maybe', 'i guess', 'i think maybe']
    const lowerAnswer = answer.toLowerCase()
    const fillerCount = fillerWords.filter(f => lowerAnswer.includes(f)).length
    if (fillerCount > 2) {
        score -= 10
        flags.push('filler_words')
        feedback.push('Too many filler words detected. Practice pausing instead of using fillers.')
    }

    // ── Metrics presence ───────────────────────────────────────────────────────
    const hasMetrics = /\d+/.test(answer)
    if (hasMetrics) {
        score += 10
        feedback.push('Good use of specific numbers or metrics.')
    } else {
        score -= 5
        flags.push('no_metrics')
        feedback.push('Add specific numbers or measurable outcomes to strengthen your answer.')
    }

    // ── Gap mention ────────────────────────────────────────────────────────────
    const gapKeywords = ['break', 'gap', 'time off', 'away', 'pause', 'career break', 'left', 'stepped back']
    const hasGapMention = gapKeywords.some(k => lowerAnswer.includes(k))

    // ── Learning mention ───────────────────────────────────────────────────────
    const learningKeywords = ['course', 'certif', 'learn', 'study', 'upskill', 'training', 'project', 'read', 'updated', 'current', 'practice']
    const hasLearningMention = learningKeywords.some(k => lowerAnswer.includes(k))
    if (hasLearningMention) {
        score += 10
        feedback.push('Good — you mentioned learning or staying current.')
    }

    // ── Weak/uncertain language ────────────────────────────────────────────────
    const weakPhrases = ["i'm not sure", "i don't know", "i might", "i'm just", "just a"]
    const weakCount = weakPhrases.filter(p => lowerAnswer.includes(p)).length
    if (weakCount > 1) {
        score -= 10
        flags.push('weak_language')
        feedback.push("Avoid uncertain language like 'I'm not sure' or 'I might'. Speak with confidence.")
    }

    // ── Strong action words ────────────────────────────────────────────────────
    const actionWords = ['led', 'managed', 'delivered', 'built', 'achieved', 'increased', 'reduced', 'launched', 'designed', 'implemented', 'owned', 'drove']
    const actionCount = actionWords.filter(w => lowerAnswer.includes(w)).length
    if (actionCount >= 2) {
        score += 10
        feedback.push('Strong action words used.')
    }

    return {
        score: Math.max(0, Math.min(100, score)),
        feedback,
        flags,
        wordCount,
        hasMetrics,
        hasGapMention,
        hasLearningMention,
        fillerCount,
    }
}

// Follow-up question logic — triggered by flags
export function getFollowUpQuestion(
    answer: string,
    flags: string[],
    category: string,
    score: number
): string | null {
    // No follow-up for strong answers
    if (score >= 80 && flags.length === 0) return null

    // Category-specific follow-ups based on flags
    if (category === 'career_gap') {
        if (flags.includes('no_metrics')) return "Can you add a specific number or outcome to make that more concrete?"
        if (flags.includes('too_short')) return "Can you walk me through a specific example from your break?"
        if (flags.includes('weak_language')) return "How would you rephrase that more confidently?"
    }

    if (category === 'confidence') {
        if (flags.includes('no_metrics')) return "What was the measurable outcome of that achievement?"
        if (flags.includes('too_short')) return "Can you expand on that using the STAR method?"
    }

    if (category === 'role_readiness') {
        if (flags.includes('no_metrics')) return "Can you quantify the impact of that work?"
        if (flags.includes('too_short')) return "What specific steps would you take in your first 30 days?"
    }

    if (category === 'work_life_balance') {
        return "What specific arrangements do you have in place to support this?"
    }

    if (category === 'leadership_after_return' || category === 'leadership') {
        if (flags.includes('no_metrics')) return "How many people were involved and what was the outcome?"
    }

    // Default fallbacks if no category matched closely
    if (flags.includes('too_short')) {
        return 'Can you give a specific example to support that?'
    }
    if (flags.includes('no_metrics')) {
        return 'Can you quantify that impact with a number or percentage?'
    }
    const lower = answer.toLowerCase()
    if (!lower.includes('learn') && lower.includes('break')) {
        return 'How did you stay updated in your field during that time?'
    }
    if (flags.includes('weak_language')) {
        return 'Try rephrasing that more confidently — what would you say if you were certain?'
    }
    return null
}
