import { CustomOption } from "./types";

/** Built-in appointment types and project categories, plus any you add. */
export const BASE_APPT: Record<string, string> = { Medical: "#ff3d5e", School: "#3da2ff", Work: "#9b6bff", Personal: "#22f08a" };
export const BASE_PROJECT: { id: string; label: string; color: string; glyph: string }[] = [
  { id: "Coding", label: "Coding", color: "#3da2ff", glyph: "</>" },
  { id: "Venture", label: "Ventures", color: "#9b6bff", glyph: "$" },
  { id: "Learning", label: "Learning", color: "#22f08a", glyph: "∑" },
  { id: "Other", label: "Other", color: "#ff3d5e", glyph: "✦" },
];
export const OPTION_COLORS = ["#3da2ff", "#9b6bff", "#ff3d5e", "#22f08a", "#ffb547", "#2ee6e6", "#ff6bd5"];

/** A stable colour for a label nobody picked a colour for. */
export function hashColor(label: string) {
  let h = 0;
  for (const c of label) h = (h * 31 + c.charCodeAt(0)) | 0;
  return OPTION_COLORS[Math.abs(h) % OPTION_COLORS.length];
}

export function apptKinds(options: CustomOption[]) {
  const map: Record<string, string> = { ...BASE_APPT };
  options.filter((o) => o.list === "appointment").forEach((o) => { map[o.label] = o.color; });
  return map;
}
export const kindColor = (map: Record<string, string>, kind: string) => map[kind] ?? hashColor(kind);

export function projectCats(options: CustomOption[]) {
  return [
    ...BASE_PROJECT,
    ...options.filter((o) => o.list === "project" && !BASE_PROJECT.some((b) => b.id === o.label))
      .map((o) => ({ id: o.label, label: o.label, color: o.color, glyph: o.label.slice(0, 1).toUpperCase() })),
  ];
}
