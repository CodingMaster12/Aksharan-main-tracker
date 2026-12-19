// Agent tool definitions — shared by chat, voice, and all apps.
// These will be implemented in Phase 3 (Agent core).

export const TOOL_NAMES = [
  "create_task",
  "update_task",
  "complete_task",
  "delete_task",
  "schedule_block",
  "move_block",
  "create_event",
  "log_habit",
  "add_assignment",
  "log_grade",
  "add_opportunity",
  "update_goal_progress",
  "add_note",
  "add_person",
  "plan_day",
  "plan_week",
  "start_focus_session",
  "set_reminder",
  "query",
  "ask_clarification",
] as const;

export type ToolName = (typeof TOOL_NAMES)[number];
