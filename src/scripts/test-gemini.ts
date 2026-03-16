import { GoogleGenerativeAI } from "@google/generative-ai"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

async function test() {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" })
    const res = await model.generateContent("Hello! What is 2 + 2?")
    console.log("Success:", res.response.text())
  } catch (e: any) {
    console.error("Failed:", e.message || e)
  }
}
test()
