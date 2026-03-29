import { Redis } from '@upstash/redis'

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
})

export const FEATURE_LIMITS: Record<string, number> = {
  interview: 3,
  negotiate: 6,
  resume: 2,
  skill_gap: 1,
  roadmap: 1,
}

export async function checkRateLimit(userId: string, feature: string) {
  const limit = FEATURE_LIMITS[feature] || 1
  
  // Get current date in IST (UTC+5:30)
  const istDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })
  const key = `ratelimit:${userId}:${feature}:${istDate}`

  // Atomic increment
  const count = await redis.incr(key)
  
  // Set TTL only on first increment (86400 seconds = 24 hours)
  if (count === 1) {
    await redis.expire(key, 86400)
  }

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    limit
  }
}
