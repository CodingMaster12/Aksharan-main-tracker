"use client";

export function VoiceButton() {
  return (
    <button
      className="fixed bottom-6 right-6 z-50 group"
      aria-label="Voice command (coming in Phase 6)"
      title="Voice commands coming soon"
    >
      <div className="relative w-16 h-16">
        {/* Outer glow */}
        <div
          className="absolute inset-0 rounded-full border border-primary/30
                      group-hover:animate-glow transition-all duration-500"
        />
        {/* Rotating ring */}
        <div className="absolute inset-1 rounded-full border border-primary/15 group-hover:animate-rotate-slow" />
        {/* Middle ring */}
        <div className="absolute inset-2.5 rounded-full border border-primary/20" />
        {/* Inner fill */}
        <div
          className="absolute inset-4 rounded-full bg-primary/[0.08] border border-primary/25
                      flex items-center justify-center group-hover:bg-primary/15 transition-all duration-300"
        >
          <div
            className="w-4 h-4 rounded-full bg-primary/50 group-hover:bg-primary/70 transition-all"
            style={{ boxShadow: "0 0 12px rgba(0, 212, 255, 0.3)" }}
          />
        </div>
      </div>
    </button>
  );
}
