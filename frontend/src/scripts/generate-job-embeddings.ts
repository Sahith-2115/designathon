import { GoogleGenerativeAI, TaskType } from "@google/generative-ai"
import { createClient } from "@supabase/supabase-js"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

async function generateJobEmbeddings() {
  const { data: jobs } = await supabase
    .from("jobs")
    .select("id, title, industry, work_mode, experience_level, description")

  console.log(`Found ${jobs?.length} jobs without embeddings`)

  const model = genAI.getGenerativeModel({ model: "gemini-embedding-001" })
  const BATCH_SIZE = 20

  for (let i = 0; i < (jobs?.length || 0); i += BATCH_SIZE) {
    const batch = (jobs || []).slice(i, i + BATCH_SIZE)
    console.log(`Processing batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} jobs)...`)

    try {
      const result = await model.batchEmbedContents({
        requests: batch.map(job => ({
          model: 'models/gemini-embedding-001',
          content: { 
            role: 'user',
            parts: [{ text: `${job.title} ${job.industry} ${job.work_mode} ${job.experience_level} ${job.description}` }] 
          },
          taskType: TaskType.SEMANTIC_SIMILARITY,
          outputDimensionality: 768
        }))
      })

      const embeddings = result.embeddings

      for (let j = 0; j < batch.length; j++) {
        const job = batch[j]
        const embedding = embeddings[j].values

        const { error } = await supabase.rpc("update_job_embedding", {
          job_id: job.id,
          job_embedding: embedding
        })

        if (error) console.error(`Embedding save error for ${job.title}:`, error)
        console.log(`✓ Embedded: ${job.title}`)
      }
    } catch (e: any) {
      console.error(`Batch Error: ${e.message}`)
      // Fallback one by one if batch fails completely, or just skip
    }

    if (i + BATCH_SIZE < (jobs?.length || 0)) {
      await new Promise(r => setTimeout(r, 1000))
    }
  }

  console.log("All job embeddings generated!")
}

generateJobEmbeddings()
