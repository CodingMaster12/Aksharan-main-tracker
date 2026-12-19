import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ScheduleCard } from "@/components/command-center/schedule-card";
import { PrioritiesCard } from "@/components/command-center/priorities-card";
import { DueSoonCard } from "@/components/command-center/due-soon-card";
import { HabitsCard } from "@/components/command-center/habits-card";
import { IBTrackerCard } from "@/components/command-center/ib-tracker-card";
import { GoalsCard } from "@/components/command-center/goals-card";
import { JarvisSaysCard } from "@/components/command-center/jarvis-says-card";
import { VoiceButton } from "@/components/command-center/voice-button";

export default async function CommandCenter() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const now = new Date();
  const greeting =
    now.getHours() < 12
      ? "Good morning"
      : now.getHours() < 18
        ? "Good afternoon"
        : "Good evening";

  return (
    <div className="min-h-screen relative">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full bg-primary/[0.02] blur-[120px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 px-4 sm:px-6 py-4 max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-8 h-8 flex-shrink-0">
            <svg viewBox="0 0 32 32" className="w-8 h-8" fill="none">
              <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1" className="text-primary/30" />
              <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="0.5" className="text-primary/20" />
              <circle cx="16" cy="16" r="5" fill="currentColor" className="text-primary/40" />
              <circle cx="16" cy="16" r="2.5" fill="currentColor" className="text-primary/70" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-[0.15em]">J.A.R.V.I.S.</h1>
            <p className="text-xs text-muted-foreground">
              {greeting}, sir.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <p className="text-sm font-mono text-primary/70 hidden sm:block">
            {now.toLocaleDateString("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </p>
          <div className="w-8 h-8 rounded-full border border-primary/15 flex items-center justify-center text-xs font-mono text-primary/60">
            {user.email?.[0]?.toUpperCase() ?? "?"}
          </div>
        </div>
      </nav>

      {/* Gradient divider */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="gradient-line" />
      </div>

      {/* Main grid */}
      <main className="relative z-10 max-w-7xl mx-auto p-4 sm:p-6 pt-6 sm:pt-8 space-y-4">
        <JarvisSaysCard />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <ScheduleCard />
          <PrioritiesCard />
          <DueSoonCard />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <HabitsCard />
          <IBTrackerCard />
        </div>

        <GoalsCard />

        {/* Bottom spacer for voice button */}
        <div className="h-20" />
      </main>

      <VoiceButton />
    </div>
  );
}
