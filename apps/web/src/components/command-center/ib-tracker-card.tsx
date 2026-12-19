import { GraduationCap } from "lucide-react";

const subjects = [
  { name: "English A", level: "HL", predicted: "—" },
  { name: "Economics", level: "HL", predicted: "—" },
  { name: "Chemistry", level: "HL", predicted: "—" },
  { name: "Physics", level: "SL", predicted: "—" },
  { name: "Math AA", level: "SL", predicted: "—" },
  { name: "French B", level: "SL", predicted: "—" },
];

export function IBTrackerCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary">
          <GraduationCap className="w-4 h-4" />
          <h2 className="text-sm font-semibold uppercase tracking-wider">
            IB 45 Tracker
          </h2>
        </div>
        <div className="text-right">
          <span className="text-2xl font-bold text-primary">—</span>
          <span className="text-xs text-muted-foreground"> / 45</span>
        </div>
      </div>
      <div className="space-y-1.5">
        {subjects.map((s) => (
          <div key={s.name} className="flex items-center justify-between py-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-foreground">{s.name}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                {s.level}
              </span>
            </div>
            <span className="text-sm font-mono text-muted-foreground">
              {s.predicted}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-1 border-t border-border/50">
          <span className="text-xs text-muted-foreground">
            TOK + EE bonus
          </span>
          <span className="text-sm font-mono text-muted-foreground">
            — / 3
          </span>
        </div>
      </div>
    </div>
  );
}
