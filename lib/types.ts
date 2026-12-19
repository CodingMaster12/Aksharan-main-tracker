export type Todo = { id: string; text: string; done: boolean };
export type CalEvent = { id: string; date: string; time: string; title: string; color: string };
export type Habit = { id: string; name: string; log: string[] };
export type Folder = { id: string; name: string; items: number; status: "Active" | "Urgent" | "Ongoing"; color: string; progress: number };

export const uid = () => Math.random().toString(36).slice(2, 10);
