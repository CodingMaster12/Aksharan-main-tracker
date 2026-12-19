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
    <div className="min-h-screen">
      {/* Header */}
      <header className="border-b border-border/50 px-4 py-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {/* Mini arc reactor */}
            <div className="relative w-8 h-8 flex-shrink-0">
              <div className="absolute inset-0 rounded-full border border-primary/50" />
              <div className="absolute inset-1.5 rounded-full border border-primary/30" />
              <div className="absolute inset-2.5 rounded-full bg-primary/30" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-wider">J.A.R.V.I.S.</h1>
              <p className="text-xs text-muted-foreground">
                {greeting}, sir.
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-mono text-primary">
              {now.toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
          </div>
        </div>
      </header>

      {/* Main grid */}
      <main className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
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
      </main>

      <VoiceButton />
    </div>
  );
}
