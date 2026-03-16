import { inngest } from '../client'
import { createClient } from '@/lib/supabase/client'
import { createClient as createServerClient } from '@supabase/supabase-js'

export const jobMatcher = inngest.createFunction(
    { id: 'job-matcher', retries: 0 },
    { event: 'gap.analysed' },
    async ({ event, step }) => {
        const { user_id } = event.data

        if (!user_id) {
            throw new Error('user_id is required for job matching')
        }

        // Use Service Role to bypass RLS for this background job
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        // 1. Fetch Profile and Non-Null Skill Embeddings
        const profileData = await step.run('fetch-profile-and-skills', async () => {
            const { data: profile } = await supabase
                .from('profiles')
                .select('target_role, industry, work_preference')
                .eq('id', event.data.user_id)
                .single()

            const { data: skills } = await supabase
                .from('skills_inventory')
                .select('embedding, skill_name')
                .eq('user_id', event.data.user_id)
                .not('embedding', 'is', null)

            console.log(`[Job Matcher] user_id used for query: ${event.data.user_id}`)
            console.log(`[Job Matcher] Number of skills found with embeddings: ${skills?.length || 0}`)

            if (!profile) throw new Error('Profile not found')

            return { profile, skills: skills || [] }
        })

        const { profile, skills } = profileData

        console.log(`[Job Matcher] Found ${skills.length} skill embeddings for user ${user_id}`)

        if (skills.length === 0) {
            return { message: 'No skill embeddings found. Cannot compute match.' }
        }

        // 2. Fetch Job Matches for each skill
        const matchedJobsMap = await step.run('compute-per-skill-matches', async () => {
            const jobMaxSim = new Map<string, { job: any, similarity: number }>()

            for (const skill of skills) {
                const embedding = typeof skill.embedding === 'string'
                    ? skill.embedding
                    : `[${skill.embedding.join(',')}]`

                const { data, error } = await supabase.rpc('match_jobs', {
                    user_embedding: embedding,
                    match_count: 30
                })

                if (error) {
                    console.error(`[Job Matcher] Error matching for skill ${skill.skill_name}:`, error)
                    continue
                }

                if (data) {
                    for (const job of data) {
                        const existing = jobMaxSim.get(job.id)
                        if (!existing || job.similarity > existing.similarity) {
                            jobMaxSim.set(job.id, { job, similarity: job.similarity })
                        }
                    }
                }
            }

            return Array.from(jobMaxSim.values())
        })

        if (matchedJobsMap.length === 0) {
            return { message: 'No suitable jobs matched.' }
        }

        // 3. Compute Composite Scores
        const matches = await step.run('compute-composite-scores', async () => {
            const employerIds = [...new Set(matchedJobsMap.map((m: any) => m.job.employer_id))]
            const { data: employers } = await supabase
                .from('employers')
                .select('*')
                .in('id', employerIds)

            const employerMap = new Map(employers?.map(e => [e.id, e]) || [])

            return matchedJobsMap.map(({ job, similarity }: any) => {
                const emp = employerMap.get(job.employer_id)
                if (!emp) return null

                // Employer Score Logic
                const flexPoints = emp.flexible_policy ? 20 : 0
                const progPoints = emp.has_returnship_program ? 30 : 0
                const leavePoints = Math.min((emp.parental_leave_weeks || 0) * 2, 20)
                const deiPoints = emp.dei_score ? (emp.dei_score / 10) : 0 

                const employerScore = ((progPoints + deiPoints + flexPoints + leavePoints) / 100)

                // Mode Match
                let modeMatch = 0
                const pref = profile.work_preference?.toLowerCase()
                const actual = job.work_mode?.toLowerCase()

                if (pref === actual) {
                    modeMatch = 1.0
                } else if (pref === 'hybrid' || actual === 'hybrid') {
                    modeMatch = 0.5
                }

                // Final Composite (Weights: Skill 50%, Employer 30%, Mode 20%)
                const skillSim = Math.max(0, Math.min(1, similarity))
                const rawScore = (skillSim * 0.5) + (employerScore * 0.3) + (modeMatch * 0.2)
                const finalScore = Math.round(Math.min(1, rawScore) * 100)

                return {
                    job_id: job.id,
                    match_score: finalScore,
                    skill_match: Math.round(skillSim * 100),
                    employer_score: Math.round(employerScore * 100),
                    mode_match: Math.round(modeMatch * 100),
                }
            }).filter(Boolean).sort((a: any, b: any) => b.match_score - a.match_score).slice(0, 15)
        })

        if (!matches || matches.length === 0) {
            return { message: 'No suitable jobs matched.' }
        }

        // 5. Insert Top 15 into job_applications exactly as requested
        await step.run('save-job-matches', async () => {
            // Clear existing AI matches that are just 'saved' to avoid duplicates stacking up endlessly
            await supabase.from('job_applications')
                .delete()
                .eq('user_id', user_id)
                .eq('status', 'saved')

            const inserts = matches.map((m: any) => ({
                user_id,
                job_id: m.job_id,
                status: 'saved',
                match_score: m.match_score,
                skill_match: m.skill_match,
                employer_score: m.employer_score,
                mode_match: m.mode_match
            }))

            console.log(`[Job Matcher] Top 3 raw similarity scores:`, inserts.slice(0, 3).map((m: any) => m.skill_match))
            console.log(`[Job Matcher] Top 3 composite match scores:`, inserts.slice(0, 3).map((m: any) => m.match_score))

            const { error } = await supabase.from('job_applications').insert(inserts)
            if (error) throw error
        })

        // 6. Trigger followup event
        await step.sendEvent('trigger-matches-complete', {
            name: 'jobs.matched',
            data: { user_id }
        })

        return { success: true, count: matches.length }
    }
)
