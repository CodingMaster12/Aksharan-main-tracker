-- JARVIS Initial Schema
-- All tables have user_id + row-level security for single-user, done properly.

create extension if not exists "uuid-ossp";

-- ============================================================
-- PROFILES
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  display_name text,
  settings jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- SUBJECTS (IB)
-- ============================================================
create table public.subjects (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  level text not null check (level in ('HL', 'SL')),
  teacher text,
  predicted_grade int check (predicted_grade between 1 and 7),
  weak_topics text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.subjects enable row level security;
create policy "Users can manage own subjects"
  on public.subjects for all using (auth.uid() = user_id);

-- ============================================================
-- ASSIGNMENTS
-- ============================================================
create table public.assignments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  title text not null,
  kind text not null default 'hw'
    check (kind in ('hw', 'test', 'IA', 'EE', 'TOK', 'CAS', 'oral', 'other')),
  due_at timestamptz,
  status text not null default 'todo'
    check (status in ('todo', 'in_progress', 'done', 'late')),
  grade numeric,
  grade_max numeric,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.assignments enable row level security;
create policy "Users can manage own assignments"
  on public.assignments for all using (auth.uid() = user_id);

-- ============================================================
-- TASKS
-- ============================================================
create table public.tasks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz,
  est_minutes int,
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high', 'urgent')),
  status text not null default 'inbox'
    check (status in ('inbox', 'todo', 'in_progress', 'done', 'someday')),
  goal_id uuid,
  subject_id uuid references public.subjects(id) on delete set null,
  project_id uuid,
  parent_task_id uuid references public.tasks(id) on delete set null,
  recurring_rule text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.tasks enable row level security;
create policy "Users can manage own tasks"
  on public.tasks for all using (auth.uid() = user_id);

-- ============================================================
-- TIME BLOCKS
-- ============================================================
create table public.time_blocks (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  task_id uuid references public.tasks(id) on delete set null,
  source text not null default 'manual'
    check (source in ('manual', 'jarvis', 'calendar')),
  created_at timestamptz not null default now()
);

alter table public.time_blocks enable row level security;
create policy "Users can manage own time_blocks"
  on public.time_blocks for all using (auth.uid() = user_id);

-- ============================================================
-- EVENTS
-- ============================================================
create table public.events (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  start_at timestamptz not null,
  end_at timestamptz,
  all_day boolean not null default false,
  location text,
  calendar_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events enable row level security;
create policy "Users can manage own events"
  on public.events for all using (auth.uid() = user_id);

-- ============================================================
-- HABITS + HABIT LOGS
-- ============================================================
create table public.habits (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  frequency text not null default 'daily'
    check (frequency in ('daily', 'weekly')),
  target_count int not null default 1,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.habits enable row level security;
create policy "Users can manage own habits"
  on public.habits for all using (auth.uid() = user_id);

create table public.habit_logs (
  id uuid primary key default uuid_generate_v4(),
  habit_id uuid not null references public.habits(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  logged_at timestamptz not null default now(),
  value int not null default 1,
  notes text
);

alter table public.habit_logs enable row level security;
create policy "Users can manage own habit_logs"
  on public.habit_logs for all using (auth.uid() = user_id);

-- ============================================================
-- GOALS + MILESTONES
-- ============================================================
create table public.goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  why text,
  target_date date,
  status text not null default 'active'
    check (status in ('active', 'paused', 'done', 'dropped')),
  module text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.goals enable row level security;
create policy "Users can manage own goals"
  on public.goals for all using (auth.uid() = user_id);

create table public.milestones (
  id uuid primary key default uuid_generate_v4(),
  goal_id uuid not null references public.goals(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

alter table public.milestones enable row level security;
create policy "Users can manage own milestones"
  on public.milestones for all using (auth.uid() = user_id);

-- Add FK from tasks to goals
alter table public.tasks
  add constraint tasks_goal_id_fkey
  foreign key (goal_id) references public.goals(id) on delete set null;

-- ============================================================
-- OPPORTUNITIES
-- ============================================================
create table public.opportunities (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  type text not null default 'other'
    check (type in ('competition', 'internship', 'hackathon', 'startup', 'talk', 'other')),
  org text,
  deadline timestamptz,
  stage text not null default 'found'
    check (stage in ('found', 'researching', 'applying', 'submitted', 'interview', 'result')),
  url text,
  requirements text,
  contact text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.opportunities enable row level security;
create policy "Users can manage own opportunities"
  on public.opportunities for all using (auth.uid() = user_id);

-- ============================================================
-- PROJECTS
-- ============================================================
create table public.projects (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  stack text,
  repo_url text,
  demo_url text,
  metrics jsonb not null default '{}',
  status text not null default 'idea'
    check (status in ('idea', 'building', 'shipped', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;
create policy "Users can manage own projects"
  on public.projects for all using (auth.uid() = user_id);

-- Add FK from tasks to projects
alter table public.tasks
  add constraint tasks_project_id_fkey
  foreign key (project_id) references public.projects(id) on delete set null;

-- ============================================================
-- PEOPLE (lightweight CRM)
-- ============================================================
create table public.people (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  role text,
  email text,
  notes text,
  last_contacted date,
  next_followup date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.people enable row level security;
create policy "Users can manage own people"
  on public.people for all using (auth.uid() = user_id);

-- ============================================================
-- NOTES
-- ============================================================
create table public.notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  content text not null default '',
  linked_type text,
  linked_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notes enable row level security;
create policy "Users can manage own notes"
  on public.notes for all using (auth.uid() = user_id);

-- ============================================================
-- CHAT MESSAGES
-- ============================================================
create table public.chat_messages (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  proposal jsonb,
  status text not null default 'sent'
    check (status in ('sent', 'proposed', 'confirmed', 'rejected')),
  created_at timestamptz not null default now()
);

alter table public.chat_messages enable row level security;
create policy "Users can manage own chat_messages"
  on public.chat_messages for all using (auth.uid() = user_id);

-- ============================================================
-- PENDING ACTIONS (confirm-first agent)
-- ============================================================
create table public.pending_actions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chat_message_id uuid references public.chat_messages(id) on delete set null,
  tool text not null,
  args jsonb not null default '{}',
  status text not null default 'proposed'
    check (status in ('proposed', 'confirmed', 'rejected', 'undone')),
  result jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

alter table public.pending_actions enable row level security;
create policy "Users can manage own pending_actions"
  on public.pending_actions for all using (auth.uid() = user_id);

-- ============================================================
-- ACTION LOG (for undo)
-- ============================================================
create table public.action_log (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pending_action_id uuid not null references public.pending_actions(id) on delete cascade,
  table_name text not null,
  row_id uuid not null,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  old_data jsonb,
  new_data jsonb,
  created_at timestamptz not null default now()
);

alter table public.action_log enable row level security;
create policy "Users can manage own action_log"
  on public.action_log for all using (auth.uid() = user_id);

-- ============================================================
-- AGENT MEMORY
-- ============================================================
create table public.agent_memory (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  key text not null,
  value text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, key)
);

alter table public.agent_memory enable row level security;
create policy "Users can manage own agent_memory"
  on public.agent_memory for all using (auth.uid() = user_id);

-- ============================================================
-- USAGE (spend guard)
-- ============================================================
create table public.usage (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  model text not null,
  input_tokens int not null default 0,
  output_tokens int not null default 0,
  estimated_cost_cents numeric not null default 0,
  tool text,
  created_at timestamptz not null default now()
);

alter table public.usage enable row level security;
create policy "Users can manage own usage"
  on public.usage for all using (auth.uid() = user_id);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  tbl text;
begin
  for tbl in
    select table_name from information_schema.columns
    where table_schema = 'public'
      and column_name = 'updated_at'
      and table_name != 'profiles'
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
       for each row execute function public.update_updated_at()',
      tbl
    );
  end loop;
end;
$$;

create trigger set_updated_at
  before update on public.profiles
  for each row execute function public.update_updated_at();
