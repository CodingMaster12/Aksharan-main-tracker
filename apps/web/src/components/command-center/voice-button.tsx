"use client";

export function VoiceButton() {
  return (
    <button
      className="fixed bottom-6 right-6 z-50 group"
      aria-label="Voice command (coming in Phase 6)"
      title="Voice commands coming soon"
    >
      <div className="relative w-16 h-16">
        {/* Outer glow ring */}
        <div
          className="absolute inset-0 rounded-full border-2 border-primary/50
                      group-hover:animate-glow transition-all"
        />
        {/* Middle ring */}
        <div className="absolute inset-2 rounded-full border border-primary/30" />
        {/* Inner circle */}
        <div
          className="absolute inset-3 rounded-full bg-primary/10 border border-primary/50
                      flex items-center justify-center group-hover:bg-primary/20 transition-all"
        >
          {/* Arc reactor core */}
          <div className="w-4 h-4 rounded-full bg-primary/60 group-hover:bg-primary/80 transition-all" />
        </div>
      </div>
    </button>
  );
}
