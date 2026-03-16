import { serve } from 'inngest/next'
import { inngest } from '@/inngest/client'
import { gapTranslator } from '@/inngest/functions/gap-translator'
import { skillGapAnalysis } from '@/inngest/functions/skill-gap-analysis'
import { jobMatcher } from '@/inngest/functions/job-matcher'
import { roadmapGenerator } from '@/inngest/functions/roadmap-generator'

export const { GET, POST, PUT } = serve({
    client: inngest,
    functions: [
        gapTranslator,
        skillGapAnalysis,
        jobMatcher,
        roadmapGenerator
    ],
})
