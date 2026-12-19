// Database types matching the Supabase schema.
// These will be auto-generated with `supabase gen types` once connected.

export interface Profile {
  id: string;
  email: string;
  display_name: string | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface Subject {
  id: string;
  user_id: string;
  name: string;
  level: "HL" | "SL";
  teacher: string | null;
  predicted_grade: number | null;
  weak_topics: string[];
  created_at: string;
  updated_at: string;
}

export interface Assignment {
  id: string;
  user_id: string;
  subject_id: string;
  title: string;
  kind: "hw" | "test" | "IA" | "EE" | "TOK" | "CAS" | "oral" | "other";
  due_at: string | null;
  status: "todo" | "in_progress" | "done" | "late";
  grade: number | null;
  grade_max: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Task {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  due_at: string | null;
  est_minutes: number | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: "inbox" | "todo" | "in_progress" | "done" | "someday";
  goal_id: string | null;
  subject_id: string | null;
  project_id: string | null;
  parent_task_id: string | null;
  recurring_rule: string | null;
  created_at: string;
  updated_at: string;
}

export interface TimeBlock {
  id: string;
  user_id: string;
  title: string;
  start_at: string;
  end_at: string;
  task_id: string | null;
  source: "manual" | "jarvis" | "calendar";
  created_at: string;
}

export interface Event {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  start_at: string;
  end_at: string | null;
  all_day: boolean;
  location: string | null;
  calendar_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Habit {
  id: string;
  user_id: string;
  name: string;
  frequency: "daily" | "weekly";
  target_count: number;
  active: boolean;
  created_at: string;
}

export interface HabitLog {
  id: string;
  habit_id: string;
  user_id: string;
  logged_at: string;
  value: number;
  notes: string | null;
}

export interface Goal {
  id: string;
  user_id: string;
  title: string;
  why: string | null;
  target_date: string | null;
  status: "active" | "paused" | "done" | "dropped";
  module: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  done: boolean;
  sort_order: number;
  created_at: string;
}

export interface Opportunity {
  id: string;
  user_id: string;
  title: string;
  type: "competition" | "internship" | "hackathon" | "startup" | "talk" | "other";
  org: string | null;
  deadline: string | null;
  stage: "found" | "researching" | "applying" | "submitted" | "interview" | "result";
  url: string | null;
  requirements: string | null;
  contact: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  stack: string | null;
  repo_url: string | null;
  demo_url: string | null;
  metrics: Record<string, unknown>;
  status: "idea" | "building" | "shipped" | "paused";
  created_at: string;
  updated_at: string;
}

export interface Person {
  id: string;
  user_id: string;
  name: string;
  role: string | null;
  email: string | null;
  notes: string | null;
  last_contacted: string | null;
  next_followup: string | null;
  created_at: string;
  updated_at: string;
}

export interface Note {
  id: string;
  user_id: string;
  title: string | null;
  content: string;
  linked_type: string | null;
  linked_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  proposal: Record<string, unknown> | null;
  status: "sent" | "proposed" | "confirmed" | "rejected";
  created_at: string;
}

export interface PendingAction {
  id: string;
  user_id: string;
  chat_message_id: string | null;
  tool: string;
  args: Record<string, unknown>;
  status: "proposed" | "confirmed" | "rejected" | "undone";
  result: Record<string, unknown> | null;
  created_at: string;
  resolved_at: string | null;
}

export interface ActionLog {
  id: string;
  user_id: string;
  pending_action_id: string;
  table_name: string;
  row_id: string;
  operation: "INSERT" | "UPDATE" | "DELETE";
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

export interface AgentMemory {
  id: string;
  user_id: string;
  key: string;
  value: string;
  created_at: string;
  updated_at: string;
}

export interface Usage {
  id: string;
  user_id: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  estimated_cost_cents: number;
  tool: string | null;
  created_at: string;
}
