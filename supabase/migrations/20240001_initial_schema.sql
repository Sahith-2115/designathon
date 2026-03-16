-- =============================================================================
-- ReEntry Platform – Initial Schema Migration
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
-- uuid-ossp not needed; gen_random_uuid() is built-in since Postgres 13
create extension if not exists "vector";

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
create table profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  full_name           text,
  last_role           text,
  industry            text,
  years_experience    text,
  break_duration      text,
  break_reason        text,
  target_role         text,
  work_preference     text,
  break_activities    text,
  onboarding_complete boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. skills_inventory
-- ---------------------------------------------------------------------------
create table skills_inventory (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references profiles (id) on delete cascade,
  skill_name   text not null,
  proficiency  text not null check (proficiency in ('beginner', 'intermediate', 'advanced')),
  last_used    text,
  source       text not null check (source in ('pre_break', 'gap_translated', 'course_completed')),
  embedding    vector(768),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. skill_gap_reports
-- ---------------------------------------------------------------------------
create table skill_gap_reports (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references profiles (id) on delete cascade,
  overall_score        integer,
  skills_coverage      jsonb default '[]'::jsonb,
  critical_gaps        jsonb default '[]'::jsonb,
  minor_gaps           jsonb default '[]'::jsonb,
  strong_skills        jsonb default '[]'::jsonb,
  transferable_skills  jsonb default '[]'::jsonb,
  generated_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 4. readiness_assessments
-- ---------------------------------------------------------------------------
create table readiness_assessments (
  id                       uuid primary key default gen_random_uuid(),
  user_id                  uuid not null references profiles (id) on delete cascade,
  confidence_score         integer,
  workplace_anxiety_score  integer,
  identity_score           integer,
  overall_readiness        integer,
  responses                jsonb default '{}'::jsonb,
  assessed_at              timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 5. learning_paths
-- ---------------------------------------------------------------------------
create table learning_paths (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles (id) on delete cascade,
  week_number      integer not null,
  skill_focus      text,
  course_title     text,
  course_url       text,
  estimated_hours  integer,
  action_type      text not null check (action_type in ('course', 'networking', 'confidence', 'application')),
  status           text not null default 'pending' check (status in ('pending', 'in_progress', 'completed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 6. employers
-- ---------------------------------------------------------------------------
create table employers (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  industry               text,
  has_returnship_program boolean not null default false,
  dei_score              integer,
  flexible_policy        boolean,
  parental_leave_weeks   integer,
  crowdsourced_rating    numeric(3, 2),
  logo_url               text,
  created_at             timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 7. jobs
-- ---------------------------------------------------------------------------
create table jobs (
  id                   uuid primary key default gen_random_uuid(),
  employer_id          uuid not null references employers (id) on delete cascade,
  title                text not null,
  description          text,
  industry             text,
  work_mode            text not null check (work_mode in ('remote', 'hybrid', 'onsite')),
  experience_level     text,
  location             text,
  salary_range         text,
  returnship_friendly  boolean not null default false,
  embedding            vector(768),
  posted_at            timestamptz not null default now(),
  created_at           timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 8. job_applications
-- ---------------------------------------------------------------------------
create table job_applications (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references profiles (id) on delete cascade,
  job_id          uuid not null references jobs (id) on delete cascade,
  match_score     numeric(5, 2),
  skill_match     numeric(5, 2),
  employer_score  numeric(5, 2),
  mode_match      numeric(5, 2),
  status          text not null default 'saved' check (status in ('saved', 'applied', 'interviewing', 'offered', 'rejected')),
  applied_at      timestamptz,
  created_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 9. mentors
-- ---------------------------------------------------------------------------
create table mentors (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid references auth.users (id) on delete set null,
  full_name             text not null,
  industry              text,
  specialisation        text,
  years_experience      integer,
  had_career_break      boolean not null default false,
  returnship_experience boolean not null default false,
  availability_slots    jsonb default '[]'::jsonb,
  bio                   text,
  avatar_url            text,
  rating                numeric(3, 2),
  session_count         integer not null default 0,
  created_at            timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 10. mentor_sessions
-- ---------------------------------------------------------------------------
create table mentor_sessions (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references profiles (id) on delete cascade,
  mentor_id        uuid not null references mentors (id) on delete cascade,
  scheduled_at     timestamptz not null,
  duration_minutes integer not null default 60,
  status           text not null default 'pending' check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  meeting_url      text,
  notes            text,
  created_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 11. progress_snapshots
-- ---------------------------------------------------------------------------
create table progress_snapshots (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references profiles (id) on delete cascade,
  overall_readiness   integer,
  skills_score        integer,
  confidence_score    integer,
  roadmap_completion  numeric(5, 2),
  jobs_applied        integer not null default 0,
  interviews_received integer not null default 0,
  snapshot_date       date not null default current_date,
  created_at          timestamptz not null default now()
);

-- =============================================================================
-- Row Level Security
-- =============================================================================

alter table profiles           enable row level security;
alter table skills_inventory   enable row level security;
alter table skill_gap_reports  enable row level security;
alter table readiness_assessments enable row level security;
alter table learning_paths     enable row level security;
alter table employers          enable row level security;
alter table jobs               enable row level security;
alter table job_applications   enable row level security;
alter table mentors            enable row level security;
alter table mentor_sessions    enable row level security;
alter table progress_snapshots enable row level security;

-- ---------------------------------------------------------------------------
-- profiles policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own profile"
  on profiles for select using (auth.uid() = id);

create policy "Users can insert their own profile"
  on profiles for insert with check (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- skills_inventory policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own skills"
  on skills_inventory for select using (auth.uid() = user_id);

create policy "Users can insert their own skills"
  on skills_inventory for insert with check (auth.uid() = user_id);

create policy "Users can update their own skills"
  on skills_inventory for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can delete their own skills"
  on skills_inventory for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- skill_gap_reports policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own gap reports"
  on skill_gap_reports for select using (auth.uid() = user_id);

create policy "Users can insert their own gap reports"
  on skill_gap_reports for insert with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- readiness_assessments policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own assessments"
  on readiness_assessments for select using (auth.uid() = user_id);

create policy "Users can insert their own assessments"
  on readiness_assessments for insert with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- learning_paths policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own learning paths"
  on learning_paths for select using (auth.uid() = user_id);

create policy "Users can insert their own learning paths"
  on learning_paths for insert with check (auth.uid() = user_id);

create policy "Users can update their own learning paths"
  on learning_paths for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can delete their own learning paths"
  on learning_paths for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- employers – publicly readable
-- ---------------------------------------------------------------------------
create policy "Employers are publicly readable"
  on employers for select using (true);

-- ---------------------------------------------------------------------------
-- jobs – publicly readable
-- ---------------------------------------------------------------------------
create policy "Jobs are publicly readable"
  on jobs for select using (true);

-- ---------------------------------------------------------------------------
-- job_applications policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own applications"
  on job_applications for select using (auth.uid() = user_id);

create policy "Users can insert their own applications"
  on job_applications for insert with check (auth.uid() = user_id);

create policy "Users can update their own applications"
  on job_applications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can delete their own applications"
  on job_applications for delete using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- mentors – publicly readable
-- ---------------------------------------------------------------------------
create policy "Mentors are publicly readable"
  on mentors for select using (true);

-- ---------------------------------------------------------------------------
-- mentor_sessions policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own sessions"
  on mentor_sessions for select using (auth.uid() = user_id);

create policy "Users can insert their own sessions"
  on mentor_sessions for insert with check (auth.uid() = user_id);

create policy "Users can update their own sessions"
  on mentor_sessions for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- progress_snapshots policies
-- ---------------------------------------------------------------------------
create policy "Users can view their own progress"
  on progress_snapshots for select using (auth.uid() = user_id);

create policy "Users can insert their own progress"
  on progress_snapshots for insert with check (auth.uid() = user_id);

-- =============================================================================
-- Indexes
-- =============================================================================

-- user_id indexes on all user-scoped tables
create index idx_skills_inventory_user_id      on skills_inventory (user_id);
create index idx_skill_gap_reports_user_id     on skill_gap_reports (user_id);
create index idx_readiness_assessments_user_id on readiness_assessments (user_id);
create index idx_learning_paths_user_id        on learning_paths (user_id);
create index idx_job_applications_user_id      on job_applications (user_id);
create index idx_mentor_sessions_user_id       on mentor_sessions (user_id);
create index idx_progress_snapshots_user_id    on progress_snapshots (user_id);

-- jobs filter indexes
create index idx_jobs_industry   on jobs (industry);
create index idx_jobs_work_mode  on jobs (work_mode);
create index idx_jobs_employer   on jobs (employer_id);

-- vector similarity search indexes (ivfflat)
create index idx_skills_embedding on skills_inventory using ivfflat (embedding vector_cosine_ops) with (lists = 100);
create index idx_jobs_embedding   on jobs             using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- =============================================================================
-- Auto-create profile on new user signup
-- =============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Seed Data – Employers (10 records)
-- =============================================================================

insert into employers (id, name, industry, has_returnship_program, dei_score, flexible_policy, parental_leave_weeks, crowdsourced_rating, logo_url) values
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567801',
    'Accenture',
    'Technology Consulting',
    true, 92, true, 18, 4.3,
    'https://logo.clearbit.com/accenture.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567802',
    'Goldman Sachs',
    'Finance',
    true, 85, false, 16, 4.1,
    'https://logo.clearbit.com/goldmansachs.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567803',
    'Google',
    'Technology',
    true, 96, true, 24, 4.6,
    'https://logo.clearbit.com/google.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567804',
    'Johnson & Johnson',
    'Healthcare',
    true, 88, true, 20, 4.2,
    'https://logo.clearbit.com/jnj.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567805',
    'Deloitte',
    'Professional Services',
    true, 90, true, 16, 4.0,
    'https://logo.clearbit.com/deloitte.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567806',
    'Microsoft',
    'Technology',
    true, 94, true, 20, 4.5,
    'https://logo.clearbit.com/microsoft.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567807',
    'Unilever',
    'Consumer Goods',
    true, 87, true, 18, 4.1,
    'https://logo.clearbit.com/unilever.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567808',
    'PayPal',
    'Fintech',
    false, 82, true, 16, 3.9,
    'https://logo.clearbit.com/paypal.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567809',
    'HubSpot',
    'Marketing Technology',
    false, 89, true, 16, 4.4,
    'https://logo.clearbit.com/hubspot.com'
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567810',
    'Salesforce',
    'Technology',
    true, 93, true, 20, 4.3,
    'https://logo.clearbit.com/salesforce.com'
  );

-- =============================================================================
-- Seed Data – Jobs (20 records)
-- =============================================================================

insert into jobs (employer_id, title, description, industry, work_mode, experience_level, location, salary_range, returnship_friendly) values

  -- Accenture
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567801',
    'Senior Business Analyst – Returnship',
    'Join Accenture''s award-winning returnship programme. You''ll work alongside experienced consultants on digital transformation projects for Fortune 500 clients. We welcome candidates returning after a career break of 1+ years and provide structured coaching and mentorship throughout.',
    'Technology Consulting', 'hybrid', 'Senior', 'London, UK', '£70,000 – £90,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567801',
    'Change Management Consultant',
    'Lead organisational change initiatives for large-scale technology implementations. Ideal for professionals with 5+ years of project delivery and stakeholder management experience.',
    'Technology Consulting', 'hybrid', 'Mid', 'Manchester, UK', '£55,000 – £70,000', false
  ),

  -- Goldman Sachs
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567802',
    'Vice President – Equity Research (Returnship)',
    'Goldman Sachs''s Returnship® is a 6-month paid programme for experienced professionals returning after a career break. This role sits within our EMEA Equity Research division covering consumer and retail sectors.',
    'Finance', 'hybrid', 'Senior', 'London, UK', '£90,000 – £120,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567802',
    'Risk Analyst – Market Risk',
    'Monitor and report on market risk exposures across trading portfolios. Strong quantitative background and Excel/Python skills required.',
    'Finance', 'onsite', 'Mid', 'London, UK', '£60,000 – £80,000', false
  ),

  -- Google
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567803',
    'Program Manager – Google re:Work',
    'Google re:Work is our global returnship programme. You will manage cross-functional programmes supporting People Operations teams, ensuring employee experience initiatives land effectively across EMEA.',
    'Technology', 'hybrid', 'Senior', 'Dublin, Ireland', '€85,000 – €110,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567803',
    'UX Researcher',
    'Conduct qualitative and quantitative research to inform product decisions across Google Workspace. Portfolio of mixed-methods research studies required.',
    'Technology', 'remote', 'Mid', 'Remote – Europe', '€70,000 – €90,000', false
  ),

  -- Johnson & Johnson
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567804',
    'Regulatory Affairs Manager',
    'Lead regulatory submissions for medical devices across EMEA markets. J&J''s RelaunchMed programme offers a structured 16-week reintegration path with dedicated mentoring.',
    'Healthcare', 'hybrid', 'Senior', 'High Wycombe, UK', '£65,000 – £82,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567804',
    'Clinical Data Manager',
    'Oversee collection, cleaning, and analysis of clinical trial data. Experience with EDC systems (Medidata Rave, Veeva Vault) preferred.',
    'Healthcare', 'hybrid', 'Mid', 'Beerse, Belgium', '€58,000 – €72,000', false
  ),

  -- Deloitte
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567805',
    'Financial Services Risk Manager',
    'Work within Deloitte''s Financial Risk practice advising banks and insurers on credit, liquidity, and operational risk frameworks under Basel IV. Open to candidates returning from career breaks.',
    'Professional Services', 'hybrid', 'Senior', 'Edinburgh, UK', '£72,000 – £95,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567805',
    'Data & Analytics Consultant',
    'Help public and private sector clients unlock value from their data. Python, SQL, and data visualisation skills (Power BI / Tableau) required.',
    'Professional Services', 'hybrid', 'Mid', 'Birmingham, UK', '£48,000 – £62,000', false
  ),

  -- Microsoft
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567806',
    'Senior Product Manager – Azure AI',
    'Own the roadmap for Azure AI Foundry developer tooling. Microsoft LEAP programme participants are actively encouraged to apply.',
    'Technology', 'hybrid', 'Senior', 'Amsterdam, Netherlands', '€100,000 – €130,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567806',
    'Customer Success Manager – Enterprise',
    'Drive adoption and value realisation for Microsoft 365 and Azure across a portfolio of enterprise accounts in financial services.',
    'Technology', 'hybrid', 'Mid', 'London, UK', '£55,000 – £72,000', false
  ),

  -- Unilever
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567807',
    'Brand Manager – Personal Care (Returnship)',
    'Unilever''s UFLP Returnship helps experienced brand professionals re-enter the industry. Lead campaign planning and innovation pipelines for iconic personal care brands.',
    'Consumer Goods', 'hybrid', 'Senior', 'London, UK', '£58,000 – £72,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567807',
    'Supply Chain Analyst',
    'Optimise end-to-end supply planning for FMCG categories. SAP IBP experience highly desirable.',
    'Consumer Goods', 'onsite', 'Mid', 'Rotterdam, Netherlands', '€50,000 – €65,000', false
  ),

  -- PayPal
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567808',
    'Senior Software Engineer – Payments Platform',
    'Build highly-available payment processing services at scale. Java/Kotlin and distributed systems experience required. Flexible hours and return-to-work coaching available.',
    'Fintech', 'remote', 'Senior', 'Remote – UK/EU', '£80,000 – £105,000', false
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567808',
    'Compliance Analyst – AML/KYC',
    'Review and enhance AML/KYC programmes across PayPal''s European entities. Experience in financial crime compliance required.',
    'Fintech', 'hybrid', 'Mid', 'Dublin, Ireland', '€55,000 – €68,000', false
  ),

  -- HubSpot
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567809',
    'Senior Content Strategist',
    'Define and execute HubSpot''s thought leadership content strategy across blogs, webinars, and social. Returns-friendly team with async-first culture and full remote flexibility.',
    'Marketing Technology', 'remote', 'Senior', 'Remote – Europe', '€65,000 – €82,000', false
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567809',
    'Marketing Operations Manager',
    'Manage HubSpot''s marketing tech stack, attribution modelling, and demand gen workflows. Marketo or Eloqua expertise preferred.',
    'Marketing Technology', 'remote', 'Mid', 'Remote – Europe', '€58,000 – €72,000', false
  ),

  -- Salesforce
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567810',
    'Solution Architect – Returnship Track',
    'Salesforce''s Pathfinder Returnship is a 16-week paid programme for experienced technologists returning after 1+ year break. Design and implement enterprise CRM solutions for global clients.',
    'Technology', 'hybrid', 'Senior', 'London, UK', '£85,000 – £110,000', true
  ),
  (
    'a1b2c3d4-e5f6-7890-abcd-ef1234567810',
    'Account Executive – SMB',
    'Own new business pipeline across Salesforce''s SMB segment in the UK. SaaS sales experience and Salesforce CRM knowledge required.',
    'Technology', 'hybrid', 'Mid', 'London, UK', '£52,000 – £65,000 + OTE', false
  );

-- =============================================================================
-- Seed Data – Mentors (8 records)
-- =============================================================================

insert into mentors (full_name, industry, specialisation, years_experience, had_career_break, returnship_experience, availability_slots, bio, avatar_url, rating, session_count) values
  (
    'Priya Mehta',
    'Technology',
    'Software Engineering & Career Transition',
    14,
    true, true,
    '[{"day":"Monday","time":"18:00"},{"day":"Wednesday","time":"18:00"},{"day":"Saturday","time":"10:00"}]',
    'I took a 3-year career break to raise my children and returned to a senior engineering role at a FAANG company. I know exactly how overwhelming re-entry can feel, and I''m passionate about helping women navigate it with confidence.',
    'https://i.pravatar.cc/150?img=1',
    4.9, 87
  ),
  (
    'Sarah Okafor',
    'Finance',
    'Investment Banking & Returnship Programmes',
    18,
    true, true,
    '[{"day":"Tuesday","time":"12:00"},{"day":"Thursday","time":"12:00"}]',
    'After a 2-year break caring for an ill parent, I returned via Goldman Sachs''s Returnship® programme and am now a Managing Director. I mentor women in finance on navigating returnship applications and rebuilding professional identity.',
    'https://i.pravatar.cc/150?img=5',
    4.8, 63
  ),
  (
    'Dr. Ananya Krishnan',
    'Healthcare',
    'Clinical Research & Regulatory Affairs',
    20,
    false, true,
    '[{"day":"Wednesday","time":"17:00"},{"day":"Friday","time":"09:00"}]',
    'As Head of Regulatory Affairs at a global pharmaceutical company, I have hired dozens of returning professionals. I help candidates understand how to position their career gap as a strength and excel in technical interviews.',
    'https://i.pravatar.cc/150?img=10',
    4.7, 45
  ),
  (
    'Emma Thornton',
    'Marketing',
    'Digital Marketing & Brand Strategy',
    12,
    true, false,
    '[{"day":"Monday","time":"19:00"},{"day":"Saturday","time":"11:00"}]',
    'I left my marketing director role for 18 months to complete a degree in digital strategy. Returning felt daunting—my confidence was low and platforms had changed entirely. Today I lead brand strategy at a global FMCG company and love helping others find their footing.',
    'https://i.pravatar.cc/150?img=20',
    4.6, 38
  ),
  (
    'Yuki Tanaka',
    'Technology Consulting',
    'Agile Delivery & Project Management',
    15,
    true, true,
    '[{"day":"Tuesday","time":"07:00"},{"day":"Thursday","time":"07:00"},{"day":"Sunday","time":"10:00"}]',
    'I managed a 3-year career break for international relocation and family caregiving. I returned through Accenture''s returnship, earned my PMP, and am now a Delivery Lead. I specialise in helping returning professionals articulate their gap-year skills.',
    'https://i.pravatar.cc/150?img=25',
    4.8, 72
  ),
  (
    'Fatima Al-Hassan',
    'Professional Services',
    'Leadership Coaching & Confidence Building',
    22,
    false, true,
    '[{"day":"Monday","time":"10:00"},{"day":"Wednesday","time":"10:00"},{"day":"Friday","time":"10:00"}]',
    'As a certified executive coach and former Partner at a Big 4 firm, I specialise in helping returning professionals rebuild their professional identity and leadership presence. My sessions focus on mindset, storytelling, and salary negotiation.',
    'https://i.pravatar.cc/150?img=32',
    4.95, 134
  ),
  (
    'Rachel Bennett',
    'Fintech',
    'Product Management & Agile',
    10,
    true, false,
    '[{"day":"Wednesday","time":"19:30"},{"day":"Saturday","time":"14:00"}]',
    'After a 2-year career break following burnout, I retrained as a product manager and joined a fintech scale-up. I mentor women who are pivoting industries or roles during their return, with a focus on building a compelling product portfolio.',
    'https://i.pravatar.cc/150?img=44',
    4.5, 29
  ),
  (
    'Claudia Fernandez',
    'Consumer Goods & Retail',
    'Supply Chain & Operations',
    16,
    true, true,
    '[{"day":"Thursday","time":"18:00"},{"day":"Saturday","time":"09:00"}]',
    'I returned to supply chain leadership after a 4-year break caring for elderly parents. The operational skills I built during that time—project coordination, resource management, crisis response—turned out to be exactly what employers wanted. I help returning women see and communicate that value.',
    'https://i.pravatar.cc/150?img=47',
    4.7, 51
  );
