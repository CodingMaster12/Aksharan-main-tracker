import { AlertTriangle } from "lucide-react";

export function DueSoonCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <AlertTriangle className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Due Soon
        </h2>
      </div>
      <div className="space-y-2">
        {["Tomorrow", "In 2 days", "In 3 days"].map((due) => (
          <div
            key={due}
            className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
          >
            <div className="h-3 bg-muted rounded w-2/3 animate-pulse" />
            <span className="text-xs text-muted-foreground">{due}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
