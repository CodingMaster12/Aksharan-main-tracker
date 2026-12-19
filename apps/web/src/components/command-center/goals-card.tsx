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
    <div className="glass-card gradient-border-top p-5 pt-7 space-y-4">
      <div className="flex items-center gap-2 text-primary">
        <Rocket className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          Goals
        </h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {goals.map((goal) => (
          <div key={goal} className="flex flex-col items-center gap-2">
            <div className="relative w-12 h-12">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="text-primary/[0.08]"
                />
                <circle
                  cx="18"
                  cy="18"
                  r="15"
                  fill="none"
                  stroke="url(#ring-gradient)"
                  strokeWidth="1.5"
                  strokeDasharray="0 94.25"
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-muted-foreground">
                0%
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground text-center leading-tight">
              {goal}
            </span>
          </div>
        ))}
      </div>
      <svg className="absolute w-0 h-0">
        <defs>
          <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00d4ff" />
            <stop offset="100%" stopColor="#f0a500" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}
