import React, { useCallback, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Heart, Hand } from "lucide-react";
import PlanetScene from "../../components/planet/PlanetScene";
import DeltaLogo from "../../components/brand/DeltaLogo";

// Opening screen, like a game: the camera travels to Planet Delta while
// a counter loads, then "Begin" dives into the planet and opens sign-in.
const IntroPage = () => {
  const navigate = useNavigate();
  const sceneRef = useRef(null);
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [flash, setFlash] = useState(false);

  const onProgress = useCallback((p) => setProgress(p), []);
  const onReady = useCallback(() => setReady(true), []);

  const begin = async () => {
    if (leaving) return;
    setLeaving(true);
    await sceneRef.current?.flyIn();
    setFlash(true);
    setTimeout(() => navigate("/login", { state: { fromIntro: true } }), 380);
  };

  return (
    <div className="relative h-[100svh] w-full overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#24305a_0%,#0f1626_62%)] text-white">
      <div className="absolute inset-0">
        <PlanetScene ref={sceneRef} mode="intro" lookY={-1.05} onProgress={onProgress} onReady={onReady} />
      </div>

      {/* Top bar */}
      <header className={`pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between px-6 py-5 transition-opacity duration-500 sm:px-10 ${leaving ? "opacity-0" : "opacity-100"}`}>
        <DeltaLogo variant="dark" size={34} />
        <Link to="/login" className="pointer-events-auto rounded-full px-4 py-2 text-sm font-semibold text-ink-200 transition-colors hover:bg-white/10 hover:text-white">
          Sign in
        </Link>
      </header>

      {/* Loading counter */}
      {!ready && (
        <div className="pointer-events-none absolute inset-x-0 bottom-[12%] flex flex-col items-center">
          <p className="font-display text-7xl font-bold tabular-nums text-white sm:text-8xl">
            {String(progress).padStart(3, "0")}
          </p>
          <p className="mt-2 text-sm text-ink-300">Approaching Planet Delta</p>
          <div className="mt-5 h-[3px] w-48 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-marker transition-[width] duration-150" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {/* Title + Begin */}
      {ready && (
        <div className={`pointer-events-none absolute inset-x-0 bottom-[7%] flex flex-col items-center px-6 text-center transition-all duration-500 ${leaving ? "translate-y-6 opacity-0" : ""}`}>
          <h1 className="flex font-display text-[22vw] font-extrabold leading-[0.85] tracking-[-0.04em] text-white sm:text-[150px]" aria-label="Delta">
            {"Delta".split("").map((ch, i) => (
              <span key={i} className="inline-block opacity-0" style={{ animation: `rise-in .7s cubic-bezier(.2,.8,.2,1) ${i * 70}ms forwards` }}>
                {ch}
              </span>
            ))}
          </h1>
          <p className="mt-4 max-w-md text-base text-ink-200 opacity-0 sm:text-lg" style={{ animation: "fade-up .6s ease 450ms forwards" }}>
            A tiny planet where every document becomes something you remember.
          </p>

          <div className="pointer-events-auto relative mt-8 opacity-0" style={{ animation: "fade-up .6s ease 700ms forwards" }}>
            <span className="absolute inset-0 rounded-full bg-marker" style={{ animation: "pulse-ring 1.8s ease-out infinite" }} />
            <button
              type="button"
              onClick={begin}
              className="relative rounded-full bg-marker px-12 py-4 font-display text-lg font-bold tracking-[0.18em] text-ink-950 shadow-[0_10px_40px_-8px_rgba(255,216,77,.6)] transition-transform hover:scale-105 active:scale-95"
            >
              BEGIN
            </button>
          </div>

          <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-400 opacity-0" style={{ animation: "fade-up .6s ease 1000ms forwards" }}>
            <Hand size={13} />
            Drag the planet to spin it
          </p>
        </div>
      )}

      <footer className={`pointer-events-none absolute bottom-3 right-5 flex items-center gap-1 text-[11px] text-ink-400 transition-opacity ${leaving ? "opacity-0" : ""}`}>
        Made with <Heart size={11} className="fill-rose-ink text-rose-ink" style={{ animation: "heartbeat 1.6s ease-in-out infinite" }} />
      </footer>

      {/* White flash when diving into the planet */}
      <div className={`pointer-events-none absolute inset-0 bg-paper transition-opacity duration-300 ${flash ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
};

export default IntroPage;
