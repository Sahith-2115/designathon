export const SKILLS_BY_ROLE: Record<string, {
  technical: string[]
  leadership: string[]
  communication: string[]
  finance_ops: string[]
}> = {
  "Product Manager": {
    technical: [
      "Product Roadmapping", "Jira / Agile Tools",
      "SQL / Data Analysis", "A/B Testing",
      "User Research", "Wireframing / Figma",
      "Google Analytics", "API Understanding",
      "OKR Frameworks", "Product Analytics"
    ],
    leadership: [
      "Team Leadership", "Stakeholder Management",
      "Strategic Planning", "Cross-functional Leadership",
      "Mentoring", "Change Management",
      "Conflict Resolution", "Executive Communication"
    ],
    communication: [
      "PRD Writing", "Presentation Skills",
      "Customer Communication", "Go-to-Market Strategy",
      "Content Strategy", "Public Speaking"
    ],
    finance_ops: [
      "Budgeting & P&L", "Revenue Forecasting",
      "Vendor Management", "Process Improvement",
      "Risk Assessment", "Reporting"
    ]
  },
  "Software Engineer": {
    technical: [
      "JavaScript / TypeScript", "React / Next.js",
      "Node.js", "Python", "Java", "SQL",
      "REST APIs", "System Design",
      "Git / Version Control", "Docker / Kubernetes",
      "AWS / Azure / GCP", "CI/CD Pipelines",
      "Testing / QA", "Microservices"
    ],
    leadership: [
      "Team Leadership", "Code Review",
      "Mentoring Junior Devs", "Technical Planning",
      "Agile / Scrum", "Stakeholder Management"
    ],
    communication: [
      "Technical Documentation", "Public Speaking",
      "Client Communication", "Cross-team Collaboration"
    ],
    finance_ops: [
      "Project Estimation", "Budget Awareness",
      "Process Improvement", "Vendor Evaluation"
    ]
  },
  "Data Analyst": {
    technical: [
      "SQL", "Python", "Excel / Sheets",
      "Tableau / Power BI", "Data Visualization",
      "Statistical Analysis", "Machine Learning Basics",
      "Google Analytics", "R Programming",
      "ETL Pipelines", "A/B Testing",
      "BigQuery / Snowflake"
    ],
    leadership: [
      "Stakeholder Management", "Strategic Planning",
      "Mentoring", "Cross-functional Collaboration"
    ],
    communication: [
      "Data Storytelling", "Presentation Skills",
      "Report Writing", "Dashboard Design"
    ],
    finance_ops: [
      "Budgeting", "Forecasting", "KPI Tracking",
      "Business Intelligence", "Reporting"
    ]
  },
  "UX Designer": {
    technical: [
      "Figma", "Adobe XD", "Sketch",
      "User Research", "Wireframing",
      "Prototyping", "Usability Testing",
      "Information Architecture", "Design Systems",
      "HTML / CSS Basics", "Accessibility (WCAG)"
    ],
    leadership: [
      "Design Leadership", "Stakeholder Management",
      "Cross-functional Collaboration", "Mentoring",
      "Workshop Facilitation"
    ],
    communication: [
      "Design Presentation", "Client Communication",
      "Copywriting for UX", "Documentation"
    ],
    finance_ops: [
      "Project Planning", "Budget Management",
      "Process Improvement", "Vendor Evaluation"
    ]
  },
  "Financial Analyst": {
    technical: [
      "Financial Modelling", "Excel / VBA",
      "SQL", "Bloomberg Terminal",
      "Python for Finance", "Valuation Methods",
      "Risk Analysis", "Power BI / Tableau",
      "SAP / ERP Systems", "Budgeting & Forecasting",
      "DCF Analysis", "Portfolio Management"
    ],
    leadership: [
      "Team Leadership", "Stakeholder Management",
      "Strategic Planning", "Mentoring",
      "Conflict Resolution"
    ],
    communication: [
      "Financial Reporting", "Presentation Skills",
      "Client Communication", "Documentation"
    ],
    finance_ops: [
      "P&L Management", "Cost Control",
      "Compliance", "Audit", "Risk Management",
      "Vendor Management", "Supply Chain Finance"
    ]
  },
  "Marketing Manager": {
    technical: [
      "Google Ads / Meta Ads", "SEO / SEM",
      "Google Analytics", "HubSpot / CRM",
      "Email Marketing", "Social Media Management",
      "Content Management Systems",
      "Marketing Automation", "A/B Testing",
      "Canva / Adobe Creative Suite"
    ],
    leadership: [
      "Team Leadership", "Campaign Strategy",
      "Stakeholder Management", "Mentoring",
      "Brand Strategy", "Change Management"
    ],
    communication: [
      "Copywriting", "Brand Management",
      "Public Relations", "Media Relations",
      "Content Strategy", "Public Speaking",
      "Social Media", "Digital Marketing"
    ],
    finance_ops: [
      "Campaign Budgeting", "ROI Analysis",
      "Vendor Management", "Reporting",
      "Process Improvement"
    ]
  },
  "Operations Manager": {
    technical: [
      "ERP Systems (SAP / Oracle)", "Excel",
      "Process Mapping", "Six Sigma / Lean",
      "Supply Chain Management", "Inventory Management",
      "Data Analysis", "Project Management Tools"
    ],
    leadership: [
      "Team Leadership", "Strategic Planning",
      "Change Management", "Mentoring",
      "Stakeholder Management", "Conflict Resolution"
    ],
    communication: [
      "Report Writing", "Presentation Skills",
      "Client Communication", "Documentation"
    ],
    finance_ops: [
      "Budgeting & Forecasting", "Cost Reduction",
      "Vendor Management", "Compliance",
      "Risk Management", "Supply Chain",
      "Process Improvement", "Reporting"
    ]
  }
}

// Default skills when role doesn't match
export const DEFAULT_SKILLS = {
  technical: [
    "Microsoft Office", "Data Analysis",
    "Project Management", "Excel",
    "SQL Basics", "CRM Tools",
    "Presentation Software", "Research"
  ],
  leadership: [
    "Team Leadership", "Strategic Planning",
    "Stakeholder Management", "Change Management",
    "Conflict Resolution", "Mentoring"
  ],
  communication: [
    "Public Speaking", "Content Writing",
    "Client Communication", "Documentation",
    "Digital Marketing", "Social Media"
  ],
  finance_ops: [
    "Budgeting", "Reporting",
    "Process Improvement", "Vendor Management",
    "Risk Management", "Compliance"
  ]
}

export function getSkillsForRole(
  targetRole: string,
  _industry: string // reserved for future use
): typeof DEFAULT_SKILLS {
  // Try exact match
  if (SKILLS_BY_ROLE[targetRole]) {
    return SKILLS_BY_ROLE[targetRole]
  }
  
  // Try partial match
  const roles = Object.keys(SKILLS_BY_ROLE)
  const matched = roles.find(r =>
    r.toLowerCase().includes(targetRole.toLowerCase()) ||
    targetRole.toLowerCase().includes(r.toLowerCase())
  )
  
  if (matched) return SKILLS_BY_ROLE[matched]
  
  return DEFAULT_SKILLS
}
