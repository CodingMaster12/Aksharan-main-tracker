export type TodoScope = "daily" | "weekly" | "long";
export type Todo = { id: string; text: string; done: boolean; scope: TodoScope };
export type CalEvent = { id: string; date: string; time: string; title: string; color: string };
export type Habit = { id: string; name: string; log: string[]; goal?: number };
export type FolderItem = { id: string; text: string; done: boolean };
export type FolderStatus = "Active" | "Urgent" | "Ongoing" | "Paused" | "Done";
export type Folder = { id: string; name: string; status: FolderStatus; color: string; notes: string; items: FolderItem[] };
export type ProjectCategory = "Coding" | "Venture" | "Learning" | "Other";
export type Project = { id: string; name: string; url: string; category: ProjectCategory; description: string; status: "Idea" | "Building" | "Live" | "Paused"; addedAt: string };
export type ApptKind = "Medical" | "School" | "Work" | "Personal";
export type Appointment = { id: string; title: string; date: string; time: string; location: string; kind: ApptKind; notes: string };

export const uid = () => Math.random().toString(36).slice(2, 10);
