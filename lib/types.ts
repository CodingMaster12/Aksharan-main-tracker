export type Todo = { id: string; text: string; done: boolean };
export type CalEvent = { id: string; date: string; time: string; title: string; color: string };
export type Habit = { id: string; name: string; log: string[] };
export type FolderItem = { id: string; text: string; done: boolean };
export type FolderStatus = "Active" | "Urgent" | "Ongoing" | "Paused" | "Done";
export type Folder = { id: string; name: string; status: FolderStatus; color: string; notes: string; items: FolderItem[] };

export const uid = () => Math.random().toString(36).slice(2, 10);
