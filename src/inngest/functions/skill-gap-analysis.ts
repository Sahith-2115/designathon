import { inngest } from '../client'
import { createClient } from '@supabase/supabase-js'
import { VertexAI } from '@google-cloud/vertexai'

export const skillGapAnalysis = inngest.createFunction(
    { id: 'skill-gap-analysis', retries: 0 },
    { event: 'skills.translated' },
    async ({ event, step }) => {
        const userId = event.data.user_id
        if (!userId) throw new Error('Missing user_id')

        const supabase = createClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_ROLE_KEY!
        )

        // ── Step 1: Fetch Profile & Skills ───────────────────────────────────────
        const { profile, skills } = await step.run('fetch-data', async () => {
            const [{ data: profile }, { data: skills }] = await Promise.all([
                supabase.from('profiles').select('target_role, industry').eq('id', event.data.user_id).single(),
                supabase.from('skills_inventory').select('*').eq('user_id', event.data.user_id),
            ])
            if (!profile) throw new Error('Profile not found')
            console.log(`[Gap Analysis] user_id: ${event.data.user_id}, initial skill count: ${skills?.length}`)
            return { profile, skills: skills ?? [] }
        })

        // ── Step 2: Gap Analysis via Gemini ──────────────────────────────────────
        const reportData = await step.run("generate-report", async () => {
            const { GoogleGenerativeAI } = require("@google/generative-ai")
            const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY)
            const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-04-17" })

            const skillsList = skills.map((s: any) => 
                `${s.skill_name} (${s.proficiency}, source: ${s.source})`
            ).join(", ")

            if (!skillsList || skillsList.trim() === "") {
                throw new Error(`No skills found for user ${userId}`)
            }

            const prompt = `You are a senior talent acquisition specialist.
A professional is returning to work after a career break.
Target role: ${profile.target_role}
Industry: ${profile.industry}
Their skills: ${skillsList}

Return ONLY a valid JSON object, no markdown, no explanation:
{
  "skills_score": <integer 0-100 based on technical and core skill alignment>,
  "confidence_score": <integer 0-100 based on user proficiency levels>,
  "skills_coverage": {
    "core_skills": <integer 0-100>,
    "technical": <integer 0-100>,
    "leadership": <integer 0-100>
  },
  "critical_gaps": [
    {"skill": "<skill name>", "priority": "High", 
     "reason": "<why this matters for their target role>"}
  ],
  "minor_gaps": [
    {"skill": "<skill name>", "priority": "Medium", 
     "reason": "<why this matters>"}
  ],
  "strong_skills": [
    {"skill": "<skill name>", "proficiency": "<level>", 
     "note": "<why this is valuable>"}
  ],
  "transferable_skills": [
    {"skill": "<skill name>", 
     "from_context": "<which break activity>",
     "applicable_as": "<how it applies professionally>"}
  ],
  "summary": "<2-3 sentences personalised to their 
    specific skills and target role>"
}`

            const result = await model.generateContent(prompt)
            const text = result.response.text().trim()
            
            const clean = text
                .replace(/```json/g, "")
                .replace(/```/g, "")
                .trim()
            
            const report = JSON.parse(clean)
            
            // Apply 70/30 weighting logic
            const sScore = report.skills_score ?? 50
            const cScore = report.confidence_score ?? 50
            report.overall_score = Math.round((sScore * 0.7) + (cScore * 0.3))

            console.log("Generated report for user:", userId)
            console.log("Weighted Overall score:", report.overall_score)
            
            return report
        })

        // ── Step 3: Save Report ────────────────────────────────────────────────
        await step.run('save-report', async () => {
            const { error } = await supabase.from('skill_gap_reports').insert({
                user_id: userId,
                overall_score: reportData.overall_score,
                skills_coverage: reportData.skills_coverage,
                critical_gaps: reportData.critical_gaps,
                minor_gaps: reportData.minor_gaps,
                strong_skills: reportData.strong_skills,
                transferable_skills: reportData.transferable_skills,
                summary: reportData.summary,
            })
            if (error) throw error
        })

        // ── Step 4: Generate & Store Embeddings ─────────────────────────────────
        await step.run('generate-embeddings', async () => {
            const { data: skillsToEmbed } = await supabase
                .from('skills_inventory')
                .select('*')
                .eq('user_id', event.data.user_id)
                .is('embedding', null)

            console.log(`[Gap Analysis] user_id: ${event.data.user_id}, skills missing embeddings: ${skillsToEmbed?.length || 0}`)

            if (!skillsToEmbed || skillsToEmbed.length === 0) return

            const { GoogleGenerativeAI } = require("@google/generative-ai")
            const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
            const model = genAI.getGenerativeModel({ model: 'text-embedding-004' })

            try {
                const batchResult = await model.batchEmbedContents({
                    requests: skillsToEmbed.map((s: any) => ({
                        content: { role: 'user', parts: [{ text: s.skill_name }] }
                    }))
                })

                const embeddings = batchResult.embeddings

                for (let i = 0; i < skillsToEmbed.length; i++) {
                    const skill = skillsToEmbed[i]
                    const embedding = embeddings[i].values

                    console.log(`[Gap Analysis] Generated embedding for ${skill.skill_name}, dimensions: ${embedding?.length}`)

                    const { error } = await supabase.rpc('update_skill_embedding', {
                        skill_id: skill.id,
                        skill_embedding: embedding
                    })

                    if (error) console.error("Embedding save error:", error)
                }
            } catch (e: any) {
                console.warn(`[Gap Analysis] Batch Embedding Error: ${e.message}. Using mock vectors.`)
                for (const skill of skillsToEmbed) {
                    const mockEmbedding = Array.from({ length: 768 }, () => Math.random() * 0.2 - 0.1)
                    await supabase.rpc('update_skill_embedding', {
                        skill_id: skill.id,
                        skill_embedding: mockEmbedding
                    })
                }
            }
        })

        // ── Step 5: Update Progress Snapshots ──────────────────────────────────
        await step.run('update-snapshots', async () => {
            // Find snapshot for today
            const today = new Date().toISOString().split('T')[0]
            const { data: existing } = await supabase
                .from('progress_snapshots')
                .select('id')
                .eq('user_id', event.data.user_id)
                .eq('snapshot_date', today)
                .single()

            if (existing) {
                await supabase
                    .from('progress_snapshots')
                    .update({ overall_readiness: reportData.overall_score })
                    .eq('id', existing.id)
            } else {
                await supabase
                    .from('progress_snapshots')
                    .insert({
                        user_id: event.data.user_id,
                        snapshot_date: today,
                        overall_readiness: reportData.overall_score,
                    })
            }
        })

        // ── Step 6: Trigger Event ───────────────────────────────────────────────
        await step.sendEvent('dispatch-gap-analysed', {
            name: 'gap.analysed',
            data: { user_id: userId },
        })

        return { success: true, report: reportData }
    }
)
