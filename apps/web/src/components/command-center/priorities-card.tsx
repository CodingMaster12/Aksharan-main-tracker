import { Target } from "lucide-react";

export function PrioritiesCard() {
  return (
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Target className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Top 3 Priorities
        </h2>
      </div>
      <div className="space-y-1">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-3 py-2.5">
            <span className="text-sm font-bold text-gold/70 w-6">
              0{n}
            </span>
            <div className="h-2.5 bg-primary/[0.06] rounded-full w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
