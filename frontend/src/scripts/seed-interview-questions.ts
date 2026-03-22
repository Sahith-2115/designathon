import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

dotenv.config({ path: path.resolve(__dirname, '../../.env.local') })

const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const questions = [
    // ── career_gap ────────────────────────────────────────────────────────────
    {
        category: 'career_gap',
        question: 'How would you explain the gap on your resume to a hiring manager?',
        difficulty: 'hard',
        tips: 'Be direct, brief, and confident. Name the reason without over-explaining. End with what you did to stay sharp.',
    },
    {
        category: 'career_gap',
        question: 'What did you do during your career break to stay current in your field?',
        difficulty: 'medium',
        tips: 'Mention courses, certifications, reading, projects, volunteering. Specifics matter more than duration.',
    },
    {
        category: 'career_gap',
        question: 'How do you feel about returning to a fast-paced work environment after time away?',
        difficulty: 'medium',
        tips: 'Show enthusiasm. Acknowledge the transition honestly. Give a concrete example of how you\'ve been preparing.',
    },
    {
        category: 'career_gap',
        question: 'What concerns, if any, do you have about returning to work?',
        difficulty: 'hard',
        tips: 'It is okay to mention concerns. Show self-awareness. Always follow with your mitigation strategy.',
    },
    {
        category: 'career_gap',
        question: 'How has your career break changed your professional perspective?',
        difficulty: 'medium',
        tips: 'Frame this positively. Mention skills gained, clarity on goals, renewed motivation.',
    },
    // ── confidence ────────────────────────────────────────────────────────────
    {
        category: 'confidence',
        question: 'Tell me about yourself and your professional background.',
        difficulty: 'easy',
        tips: 'Structure: past role, key achievement, break (brief), why you are excited to return.',
    },
    {
        category: 'confidence',
        question: 'What is your greatest professional achievement?',
        difficulty: 'medium',
        tips: 'Use the STAR method. Include a metric. Choose something from your strongest years.',
    },
    {
        category: 'confidence',
        question: 'How do you handle situations where you are behind on current tools or technologies?',
        difficulty: 'medium',
        tips: 'Show a growth mindset. Give an example of quickly learning something new.',
    },
    {
        category: 'confidence',
        question: 'What unique value do you bring to this role that someone without a career break might not?',
        difficulty: 'hard',
        tips: 'This is your differentiator. Mention perspective, resilience, life skills that translate professionally.',
    },
    // ── role_readiness ────────────────────────────────────────────────────────
    {
        category: 'role_readiness',
        question: 'Why are you specifically interested in returning to this type of role?',
        difficulty: 'medium',
        tips: 'Be specific to the role. Connect your past experience to current market needs.',
    },
    {
        category: 'role_readiness',
        question: 'How have you kept your technical skills current?',
        difficulty: 'medium',
        tips: 'Name specific tools, courses, or projects. Be concrete, not vague.',
    },
    {
        category: 'role_readiness',
        question: 'Where do you see yourself in 2 years after returning to work?',
        difficulty: 'easy',
        tips: 'Show ambition but also realism. Mention building back momentum before leaping ahead.',
    },
    {
        category: 'role_readiness',
        question: 'How would you approach your first 90 days back in a role?',
        difficulty: 'medium',
        tips: 'Structure: listen and learn, build relationships, deliver one early win.',
    },
    // ── work_life_balance ─────────────────────────────────────────────────────
    {
        category: 'work_life_balance',
        question: 'How will you manage work-life balance now that you are returning?',
        difficulty: 'medium',
        tips: 'Show you have thought this through. Be specific. Avoid sounding defensive.',
    },
    {
        category: 'work_life_balance',
        question: 'What support systems do you have in place to ensure you can fully commit to this role?',
        difficulty: 'medium',
        tips: 'Be concrete. Childcare, scheduling, partner support. Shows planning and reliability.',
    },
    {
        category: 'work_life_balance',
        question: 'How did you manage your time and stay productive during your career break?',
        difficulty: 'easy',
        tips: 'Highlight structure, self-discipline, projects completed. Avoid saying you were just at home.',
    },
    // ── leadership_after_return ───────────────────────────────────────────────
    {
        category: 'leadership_after_return',
        question: 'How do you plan to re-establish credibility with a new team?',
        difficulty: 'medium',
        tips: 'Focus on listening first, delivering early, building trust through consistency.',
    },
    {
        category: 'leadership_after_return',
        question: 'Have you mentored or led others during your break, even informally?',
        difficulty: 'easy',
        tips: 'Think broadly — community groups, school committees, volunteer coordination. All count.',
    },
    {
        category: 'leadership_after_return',
        question: 'How do you stay motivated when you face imposter syndrome returning after a break?',
        difficulty: 'hard',
        tips: 'Acknowledge it is common. Show concrete strategies you use.',
    },
    {
        category: 'leadership_after_return',
        question: 'Describe a challenging situation you navigated during your break that required leadership.',
        difficulty: 'hard',
        tips: 'Household management, caregiving decisions, community projects all count. Frame professionally.',
    },
]

async function main() {
    console.log('Seeding interview questions...')

    // Clear existing to avoid duplicates
    const { error: delError } = await supabase.from('interview_questions').delete().neq('id', '00000000-0000-0000-0000-000000000000')
    if (delError) console.warn('Clear warning:', delError.message)

    const { data, error } = await supabase.from('interview_questions').insert(questions).select()

    if (error) {
        console.error('Seed failed:', error.message)
        process.exit(1)
    }

    console.log(`✅ Seeded ${data.length} interview questions across 5 categories.`)
}

main()
