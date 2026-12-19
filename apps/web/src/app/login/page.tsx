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
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Arc reactor logo */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-20 h-20">
            <div className="absolute inset-0 rounded-full border-2 border-primary animate-glow" />
            <div className="absolute inset-3 rounded-full border border-primary/50" />
            <div className="absolute inset-6 rounded-full bg-primary/20 border border-primary/70" />
            <div className="absolute inset-[30%] rounded-full bg-primary/40" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-center tracking-wider">
              J.A.R.V.I.S.
            </h1>
            <p className="text-muted-foreground text-center text-sm mt-1">
              Personal Operating System
            </p>
          </div>
        </div>

        {sent ? (
          <div className="bg-card border border-border rounded-xl p-6 text-center space-y-2">
            <p className="text-primary font-medium">Check your email</p>
            <p className="text-sm text-muted-foreground">
              I&apos;ve sent a magic link to <strong>{email}</strong>. Click it
              to sign in, sir.
            </p>
          </div>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="bg-card border border-border rounded-xl p-6 space-y-4">
              <label
                htmlFor="email"
                className="block text-sm font-medium text-muted-foreground"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full bg-muted border border-input rounded-lg px-4 py-2.5 text-sm
                           text-foreground placeholder:text-muted-foreground
                           focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent
                           transition-all"
              />
              {error && (
                <p className="text-destructive text-sm">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary text-primary-foreground font-medium rounded-lg
                           px-4 py-2.5 text-sm hover:bg-primary/90
                           disabled:opacity-50 disabled:cursor-not-allowed
                           transition-all"
              >
                {loading ? "Sending..." : "Send magic link"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
