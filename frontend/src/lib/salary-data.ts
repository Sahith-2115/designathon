export const SALARY_DATA: Record<string, 
  Record<string, Record<string, {
    min: number, max: number, median: number
  }>>> = {
  "Product Manager": {
    "Technology": {
      "1-3 years": { min: 800000, max: 1400000, median: 1100000 },
      "4-7 years": { min: 1500000, max: 2800000, median: 2000000 },
      "8-12 years": { min: 2800000, max: 5000000, median: 3500000 },
      "12+ years": { min: 4500000, max: 8000000, median: 6000000 }
    },
    "Finance": {
      "1-3 years": { min: 700000, max: 1200000, median: 950000 },
      "4-7 years": { min: 1200000, max: 2200000, median: 1700000 },
      "8-12 years": { min: 2200000, max: 4000000, median: 3000000 },
      "12+ years": { min: 3500000, max: 6500000, median: 5000000 }
    },
    "Marketing": {
      "1-3 years": { min: 600000, max: 1100000, median: 850000 },
      "4-7 years": { min: 1100000, max: 2000000, median: 1500000 },
      "8-12 years": { min: 2000000, max: 3500000, median: 2700000 },
      "12+ years": { min: 3000000, max: 5500000, median: 4000000 }
    }
  },
  "Software Engineer": {
    "Technology": {
      "1-3 years": { min: 600000, max: 1200000, median: 900000 },
      "4-7 years": { min: 1200000, max: 2500000, median: 1800000 },
      "8-12 years": { min: 2500000, max: 5000000, median: 3500000 },
      "12+ years": { min: 4000000, max: 8000000, median: 6000000 }
    },
    "Finance": {
      "1-3 years": { min: 700000, max: 1300000, median: 1000000 },
      "4-7 years": { min: 1300000, max: 2800000, median: 2000000 },
      "8-12 years": { min: 2800000, max: 5500000, median: 4000000 },
      "12+ years": { min: 4500000, max: 9000000, median: 7000000 }
    }
  },
  "Data Analyst": {
    "Technology": {
      "1-3 years": { min: 500000, max: 900000, median: 700000 },
      "4-7 years": { min: 900000, max: 1800000, median: 1300000 },
      "8-12 years": { min: 1800000, max: 3500000, median: 2500000 },
      "12+ years": { min: 3000000, max: 6000000, median: 4500000 }
    },
    "Finance": {
      "1-3 years": { min: 600000, max: 1100000, median: 850000 },
      "4-7 years": { min: 1100000, max: 2200000, median: 1600000 },
      "8-12 years": { min: 2000000, max: 4000000, median: 3000000 },
      "12+ years": { min: 3500000, max: 7000000, median: 5000000 }
    }
  },
  "UX Designer": {
    "Technology": {
      "1-3 years": { min: 500000, max: 1000000, median: 750000 },
      "4-7 years": { min: 1000000, max: 2000000, median: 1500000 },
      "8-12 years": { min: 2000000, max: 3800000, median: 2800000 },
      "12+ years": { min: 3500000, max: 6500000, median: 5000000 }
    }
  },
  "Marketing Manager": {
    "Marketing": {
      "1-3 years": { min: 500000, max: 900000, median: 700000 },
      "4-7 years": { min: 900000, max: 1800000, median: 1300000 },
      "8-12 years": { min: 1800000, max: 3500000, median: 2500000 },
      "12+ years": { min: 3000000, max: 6000000, median: 4000000 }
    }
  },
  "Financial Analyst": {
    "Finance": {
      "1-3 years": { min: 600000, max: 1100000, median: 850000 },
      "4-7 years": { min: 1100000, max: 2200000, median: 1600000 },
      "8-12 years": { min: 2200000, max: 4500000, median: 3200000 },
      "12+ years": { min: 4000000, max: 8000000, median: 6000000 }
    }
  }
}

export function getSalaryRange(
  targetRole: string,
  industry: string,
  yearsExperience: string
): { min: number, max: number, median: number } | null {
  // Try exact match first
  const roleData = SALARY_DATA[targetRole]
  if (roleData) {
    const industryData = roleData[industry]
    if (industryData) {
      return industryData[yearsExperience] || null
    }
  }
  
  // Fuzzy match — find closest role
  const roles = Object.keys(SALARY_DATA)
  const matchedRole = roles.find(r => 
    r.toLowerCase().includes(targetRole.toLowerCase()) ||
    targetRole.toLowerCase().includes(r.toLowerCase())
  )
  
  if (matchedRole) {
    const industryData = SALARY_DATA[matchedRole][industry] ||
      SALARY_DATA[matchedRole]["Technology"]
    if (industryData) {
      return industryData[yearsExperience] || 
        industryData["4-7 years"]
    }
  }
  
  // Fallback to generic mid-level tech range
  return { 
    min: 1200000, 
    max: 2500000, 
    median: 1800000 
  }
}

export function formatSalary(amount: number): string {
  if (amount >= 10000000) {
    return \`₹${(amount / 10000000).toFixed(1)}Cr\`
  } else if (amount >= 100000) {
    return \`₹${(amount / 100000).toFixed(1)}L\`
  }
  return \`₹${amount.toLocaleString()}\`
}
