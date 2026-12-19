import { Clock } from "lucide-react";

export function ScheduleCard() {
  return (
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Clock className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Today&apos;s Schedule
        </h2>
      </div>
      <div className="space-y-1">
        {["8:00 AM", "10:00 AM", "1:00 PM", "3:30 PM"].map((time) => (
          <div
            key={time}
            className="flex items-center gap-3 py-2.5 border-l-2 border-primary/15 pl-3
                       hover:border-primary/40 transition-colors"
          >
            <span className="text-xs text-primary/60 font-mono w-16 flex-shrink-0">
              {time}
            </span>
            <div className="h-2.5 bg-primary/[0.06] rounded-full w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
