import { Flame } from "lucide-react";

const habits = [
  "Workout",
  "SAT Practice",
  "Coding",
  "Reading",
  "Sleep Target",
  "IB Review",
];

export function HabitsCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Flame className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Habits
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {habits.map((habit) => (
          <div
            key={habit}
            className="flex items-center gap-2 py-1.5 px-2 rounded-lg bg-muted/50"
          >
            <div className="w-4 h-4 rounded border border-border flex-shrink-0" />
            <span className="text-xs text-muted-foreground truncate">
              {habit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
