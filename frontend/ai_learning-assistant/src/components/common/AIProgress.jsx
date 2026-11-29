import React, { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

// Shown while Gemini works: rotating steps + elapsed time,
// so a 10-second wait feels like progress, not a freeze.
const AIProgress = ({ steps = [], label = "Generating" }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(t);
  }, []);

  const step = steps.length ? steps[Math.min(Math.floor(elapsed / 3), steps.length - 1)] : null;
  const pct = Math.min(92, Math.round((1 - Math.exp(-elapsed / 7)) * 100));

  return (
    <div className="panel animate-flip-in p-5" role="status" aria-live="polite">
      <div className="flex items-center gap-3">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-marker">
          <Sparkles size={18} className="animate-pulse" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">{label}</p>
          <p className="truncate text-xs text-ink-400">{step}</p>
        </div>
        <span className="text-xs font-semibold tabular-nums text-ink-400">{elapsed}s</span>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-ink-100">
        <div className="h-full rounded-full bg-pen-600 transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

export default AIProgress;
