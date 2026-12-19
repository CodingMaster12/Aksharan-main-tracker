import { GraduationCap } from "lucide-react";

const subjects = [
  { name: "English A", level: "HL", predicted: "\u2014" },
  { name: "Economics", level: "HL", predicted: "\u2014" },
  { name: "Chemistry", level: "HL", predicted: "\u2014" },
  { name: "Physics", level: "SL", predicted: "\u2014" },
  { name: "Math AA", level: "SL", predicted: "\u2014" },
  { name: "French B", level: "SL", predicted: "\u2014" },
];

export function IBTrackerCard() {
  return (
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary">
          <GraduationCap className="w-4 h-4" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            IB 45 Tracker
          </h2>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-gradient">&mdash;</span>
          <span className="text-xs text-muted-foreground"> / 45</span>
        </div>
      </div>
      <div className="space-y-1">
        {subjects.map((s) => (
          <div key={s.name} className="flex items-center justify-between py-1.5">
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground">{s.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/[0.06] text-primary/60 font-mono">
                {s.level}
              </span>
            </div>
            <span className="text-sm font-mono text-muted-foreground">
              {s.predicted}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-2 border-t border-primary/[0.06]">
          <span className="text-xs text-muted-foreground">
            TOK + EE bonus
          </span>
          <span className="text-sm font-mono text-muted-foreground">
            &mdash; / 3
          </span>
        </div>
      </div>
    </div>
  );
}
