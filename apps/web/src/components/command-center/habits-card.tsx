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
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-3">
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
            className="flex items-center gap-2.5 py-2 px-3 rounded-lg bg-primary/[0.03]
                       border border-primary/[0.06] hover:border-primary/15 transition-colors"
          >
            <div className="w-4 h-4 rounded border border-primary/20 flex-shrink-0" />
            <span className="text-xs text-muted-foreground truncate">
              {habit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
