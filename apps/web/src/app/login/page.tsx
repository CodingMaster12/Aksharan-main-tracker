"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      setError(error.message);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] rounded-full bg-primary/[0.03] blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[600px] h-[400px] rounded-full bg-gold/[0.02] blur-[100px]" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 px-6 py-5 max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ArcReactorIcon className="w-8 h-8" />
          <span className="text-lg font-bold tracking-[0.2em]">JARVIS</span>
        </div>
        <a href="#" className="btn-outline px-5 py-2 text-sm">About</a>
      </nav>

      {/* Gradient divider */}
      <div className="max-w-6xl mx-auto px-6">
        <div className="gradient-line" />
      </div>

      {/* Hero */}
      <main className="relative z-10 max-w-6xl mx-auto px-6 pt-16 pb-24">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          {/* Left: headline + sub */}
          <div className="space-y-6">
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold leading-[1.05] tracking-tight">
              Your life.
              <br />
              <span className="text-gradient">Fully managed.</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-md leading-relaxed">
              A voice-first personal operating system built for an IB Diploma student
              who refuses to settle. Tasks, habits, grades, goals — one HUD to run it all.
            </p>

            {/* Feature pills */}
            <div className="flex flex-wrap gap-2 pt-2">
              {["Voice Control", "IB Tracker", "Smart Planner", "Goal Engine"].map((f) => (
                <span
                  key={f}
                  className="px-3 py-1.5 text-xs font-medium rounded-full border border-primary/15 text-muted-foreground bg-primary/[0.03]"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* Right: arc reactor visual + sign-in card */}
          <div className="relative flex flex-col items-center gap-8">
            {/* Arc reactor sphere */}
            <div className="relative w-56 h-56 animate-float">
              {/* Outer rotating ring */}
              <div className="absolute inset-0 rounded-full border border-primary/20 animate-rotate-slow" />
              <div
                className="absolute inset-2 rounded-full"
                style={{
                  background: "radial-gradient(circle at 35% 35%, rgba(0, 212, 255, 0.15), rgba(240, 165, 0, 0.08) 50%, rgba(0, 212, 255, 0.05) 100%)",
                  boxShadow: "0 0 60px rgba(0, 212, 255, 0.1), inset 0 0 40px rgba(0, 212, 255, 0.05)",
                }}
              />
              {/* Inner rings */}
              <div className="absolute inset-6 rounded-full border border-primary/15" />
              <div className="absolute inset-12 rounded-full border border-primary/20" />
              <div
                className="absolute inset-16 rounded-full"
                style={{
                  background: "radial-gradient(circle, rgba(0, 212, 255, 0.4), rgba(0, 212, 255, 0.1))",
                  boxShadow: "0 0 30px rgba(0, 212, 255, 0.3)",
                }}
              />
              {/* Core */}
              <div className="absolute inset-[42%] rounded-full bg-primary/80" style={{ boxShadow: "0 0 20px rgba(0, 212, 255, 0.6)" }} />
              {/* HUD lines */}
              <div className="absolute top-1/2 left-0 w-5 h-px bg-primary/20" />
              <div className="absolute top-1/2 right-0 w-5 h-px bg-primary/20" />
              <div className="absolute top-0 left-1/2 w-px h-5 bg-primary/20" />
              <div className="absolute bottom-0 left-1/2 w-px h-5 bg-primary/20" />
            </div>

            {/* Sign in card */}
            <div className="w-full max-w-sm glass-card p-6 space-y-5">
              {sent ? (
                <div className="text-center space-y-3 py-4">
                  <div className="w-12 h-12 mx-auto rounded-full border border-primary/30 flex items-center justify-center">
                    <svg className="w-6 h-6 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <p className="text-primary font-semibold text-lg">Check your email</p>
                  <p className="text-sm text-muted-foreground">
                    Magic link sent to <strong className="text-foreground">{email}</strong>.
                    <br />Click it to sign in, sir.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <label htmlFor="email" className="block text-sm text-muted-foreground">
                      Email
                    </label>
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      required
                      className="w-full bg-input border border-primary/10 rounded-lg px-4 py-3 text-sm
                                 text-foreground placeholder:text-muted-foreground/50
                                 focus:outline-none focus:ring-1 focus:ring-primary/30 focus:border-primary/20
                                 transition-all"
                    />
                  </div>
                  {error && (
                    <p className="text-destructive text-sm">{error}</p>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full btn-gold px-4 py-3 text-sm
                               disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {loading ? "Sending..." : "Sign in with magic link"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Bottom feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-24">
          {[
            { n: "1", title: "You speak", desc: "Voice-first. No menus, no typing." },
            { n: "2", title: "JARVIS plans", desc: "Tasks, deadlines, habits — handled." },
            { n: "3", title: "You execute", desc: "One dashboard. Total clarity." },
          ].map((item) => (
            <div key={item.n} className="glass-card gradient-border-top p-6 pt-8 space-y-2">
              <span className="text-gold font-bold text-sm">{item.n}</span>
              <h3 className="text-lg font-bold">{item.title}</h3>
              <p className="text-sm text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

function ArcReactorIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none">
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1" className="text-primary/30" />
      <circle cx="16" cy="16" r="10" stroke="currentColor" strokeWidth="0.5" className="text-primary/20" />
      <circle cx="16" cy="16" r="5" fill="currentColor" className="text-primary/40" />
      <circle cx="16" cy="16" r="2.5" fill="currentColor" className="text-primary/70" />
    </svg>
  );
}
