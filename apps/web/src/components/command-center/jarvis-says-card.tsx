import { Sparkles } from "lucide-react";

export function JarvisSaysCard() {
  return (
    <div className="bg-card border border-primary/20 rounded-xl p-5 space-y-3">
      <div className="flex items-center gap-2 text-primary">
        <Sparkles className="w-4 h-4" />
        <h2 className="text-sm font-semibold uppercase tracking-wider">
          JARVIS Says
        </h2>
      </div>
      <p className="text-sm text-muted-foreground italic">
        &ldquo;Good evening, sir. I&apos;m still warming up my systems. Once
        we&apos;re fully operational, I&apos;ll have a daily insight ready for
        you here.&rdquo;
      </p>
    </div>
  );
}
