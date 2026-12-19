import { Clock } from "lucide-react";

export function ScheduleCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Clock className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Today&apos;s Schedule
        </h2>
      </div>
      <div className="space-y-2">
        {["8:00 AM", "10:00 AM", "1:00 PM", "3:30 PM"].map((time) => (
          <div
            key={time}
            className="flex items-center gap-3 py-2 border-l-2 border-border pl-3"
          >
            <span className="text-xs text-muted-foreground font-mono w-16">
              {time}
            </span>
            <div className="h-3 bg-muted rounded w-full animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
