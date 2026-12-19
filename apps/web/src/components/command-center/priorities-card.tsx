import { Target } from "lucide-react";

export function PrioritiesCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Target className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Top 3 Priorities
        </h2>
      </div>
      <div className="space-y-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className="flex items-center gap-3 py-2">
            <span className="text-xs font-mono text-primary/70 w-5">
              0{n}
            </span>
            <div className="h-3 bg-muted rounded w-full animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
