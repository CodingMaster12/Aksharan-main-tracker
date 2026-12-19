import { AlertTriangle } from "lucide-react";

export function DueSoonCard() {
  return (
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <AlertTriangle className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Due Soon
        </h2>
      </div>
      <div className="space-y-1">
        {["Tomorrow", "In 2 days", "In 3 days"].map((due) => (
          <div
            key={due}
            className="flex items-center justify-between py-2.5 border-b border-primary/[0.06] last:border-0"
          >
            <div className="h-2.5 bg-primary/[0.06] rounded-full w-2/3" />
            <span className="text-xs text-gold/50 font-mono">{due}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
