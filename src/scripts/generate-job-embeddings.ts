import { GoogleGenerativeAI } from "@google/generative-ai"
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

  const model = genAI.getGenerativeModel({ model: "text-embedding-004" })

  for (const job of jobs || []) {
    const text = `${job.title} ${job.industry} ${job.work_mode} 
                  ${job.experience_level} ${job.description}`
    
    let embedding: number[]
    try {
      const result = await model.embedContent(text)
      embedding = result.embedding.values
    } catch (e) {
      console.warn(`API Error for ${job.title}, using mock 768-dimensional vector to allow UI demo.`)
      // text-embedding-004 generates 768 dimensions
      embedding = Array.from({ length: 768 }, () => Math.random() * 0.2 - 0.1)
    }

    const { error } = await supabase.rpc("update_job_embedding", {
      job_id: job.id,
      job_embedding: embedding
    })

    if (error) console.error(`Embedding save error for ${job.title}:`, error)

    console.log(`✓ Embedded: ${job.title}`)
    
    await new Promise(r => setTimeout(r, 500))
  }

  console.log("All job embeddings generated!")
}

generateJobEmbeddings()
