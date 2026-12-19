import { Sparkles } from "lucide-react";

export function JarvisSaysCard() {
  return (
    <div className="glass-card p-5 space-y-3 border-primary/15">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-gold" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gold">
          JARVIS Says
        </h2>
      </div>
      <p className="text-sm text-muted-foreground leading-relaxed italic">
        &ldquo;Good evening, sir. I&apos;m still warming up my systems. Once
        we&apos;re fully operational, I&apos;ll have a daily insight ready for
        you here.&rdquo;
      </p>
    </div>
  );
}
