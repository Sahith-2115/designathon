'use server'

import { createClient } from '@/lib/supabase/server'
import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY!)

export async function generateMatchExplanation(jobId: string, userId: string) {
    const supabase = await createClient()

    // 1. Fetch user skills
    const { data: skills } = await supabase
        .from('skills_inventory')
        .select('skill_name, proficiency')
        .eq('user_id', userId)

    // 2. Fetch job details
    const { data: job } = await supabase
        .from('jobs')
        .select('*, employers(name)')
        .eq('id', jobId)
        .single()

    if (!job || !skills) {
        return { success: false, error: 'Could not load data for explanation.' }
    }

    const employerName = Array.isArray(job.employers) ? job.employers[0]?.name : job.employers?.name

    const prompt = `You are a career coach helping a professional return to work after a career break.
    Explain in 2-3 short, encouraging sentences why this specific job matches their profile.
    
    User's Skills: ${skills.map((s: any) => `${s.skill_name} (${s.proficiency})`).join(', ')}
    
    Job Details:
    Role: ${job.title} at ${employerName}
    Industry: ${job.industry}
    Description: ${job.description}
    
    Keep the tone professional, empowering, and highly specific to the intersection of their skills and the job. Do not use asterisks or markdown formatting.`

    try {
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })
        const result = await model.generateContent(prompt)
        return { success: true, explanation: result.response.text().trim() }
    } catch (e: any) {
        console.error('[generateMatchExplanation] error:', e)
        return { success: false, error: "Something went wrong. Please try again." }
    }
}

export async function updateApplicationStatus(applicationId: string, status: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { success: false, error: 'Unauthorized' }

    const { error } = await supabase
        .from('job_applications')
        .update({ status })
        .eq('id', applicationId)
        .eq('user_id', user.id)

    if (error) {
        console.error('[updateApplicationStatus] error:', error)
        return { success: false, error: "Something went wrong. Please try again." }
    }
    return { success: true }
}

export async function saveJob(jobId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return { success: false, error: 'Unauthorized' }

    // Check if exists
    const { data: existing } = await supabase
        .from('job_applications')
        .select('id, status')
        .eq('user_id', user.id)
        .eq('job_id', jobId)
        .single()

    if (existing) {
        if (existing.status !== 'saved') {
            await updateApplicationStatus(existing.id, 'saved')
        }
        return { success: true, message: 'Already saved' }
    }

    // Since this is a manual save (not from AI Matcher), we don't have the granular scores, 
    // so we insert it cleanly just to track the state.
    const { error } = await supabase.from('job_applications').insert({
        user_id: user.id,
        job_id: jobId,
        status: 'saved',
        match_score: null // Manual save, not algorithmically scored
    })

    if (error) {
        console.error('[saveJob] error:', error)
        return { success: false, error: "Something went wrong. Please try again." }
    }
    return { success: true }
}

export async function searchJobs(query: string) {
    const supabase = await createClient()

    try {
        // Embed the search query
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/embedding-001:embedContent?key=${process.env.GOOGLE_AI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'models/embedding-001',
                content: { parts: [{ text: query }] }
            })
        })

        if (!res.ok) throw new Error("Search embedding failed")

        const data = await res.json()
        const queryVector = data.embedding?.values

        if (!queryVector) throw new Error("No embedding returned")

        // Format for pgvector
        const formattedVector = `[${queryVector.join(',')}]`

        // Execute vector search via RPC
        const { data: matches, error } = await supabase.rpc('match_jobs', {
            user_embedding: formattedVector,
            match_count: 10
        })

        if (error) throw error

        return { success: true, jobs: matches }

    } catch (e: any) {
        console.error('[searchJobs] error:', e)
        return { success: false, error: "Something went wrong. Please try again." }
    }
}
