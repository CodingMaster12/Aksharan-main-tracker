import { Rocket } from "lucide-react";

const goals = [
  "IB 45",
  "SAT 1550+",
  "YC Start-up Job",
  "Python/ML",
  "5+ Tech Projects",
  "TEDx Talk",
  "Mentor (Ravi)",
  "Get Fit",
  "Revenue Website",
  "Tech Internship",
  "DECA Glass",
  "School Web Council",
  "Hackathon + Case Comp",
  "IB Study App",
  "Life Planner",
  "1st Place Hackathon",
];

export function GoalsCard() {
  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Rocket className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Goals
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {goals.map((goal) => (
          <div key={goal} className="flex flex-col items-center gap-1.5">
            {/* Progress ring placeholder */}
            <div className="relative w-10 h-10">
              <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="0 94.25"
                  className="text-primary/30"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[9px] font-mono text-muted-foreground">
                0%
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground text-center leading-tight">
              {goal}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
