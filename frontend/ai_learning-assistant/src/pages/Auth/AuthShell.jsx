import React, { Suspense, lazy, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Heart, MessageSquare, Layers, ClipboardCheck, LineChart } from "lucide-react";
import DeltaLogo from "../../components/brand/DeltaLogo";

const PlanetScene = lazy(() => import("../../components/planet/PlanetScene"));

// Labels orbiting the planet (positions are % of the panel)
const ORBIT_LABELS = [
  { icon: MessageSquare, text: "Ask your PDF", style: { top: "24%", left: "10%" }, delay: "0s" },
  { icon: Layers, text: "Flashcards", style: { top: "20%", right: "11%" }, delay: ".6s" },
  { icon: ClipboardCheck, text: "Quizzes", style: { top: "58%", left: "7%" }, delay: "1.2s" },
  { icon: LineChart, text: "Progress", style: { top: "62%", right: "8%" }, delay: "1.8s" },
];

// Split layout shared by the sign-in and sign-up pages.
const AuthShell = ({ children }) => {
  const location = useLocation();
  const fromIntro = Boolean(location.state?.fromIntro);
  const [veil, setVeil] = useState(fromIntro);

  // Coming from the intro "dive": fade in from the white flash
  useEffect(() => {
    if (!fromIntro) return undefined;
    const t = setTimeout(() => setVeil(false), 60);
    return () => clearTimeout(t);
  }, [fromIntro]);

  return (
    <div className="relative grid min-h-screen bg-paper lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_50%_45%,#24305a_0%,#0f1626_65%)] text-white lg:block">
        <div className="absolute inset-0">
          <Suspense fallback={null}>
            <PlanetScene mode="ambient" lookY={-0.1} />
          </Suspense>
        </div>

        {ORBIT_LABELS.map(({ icon: Icon, text, style, delay }) => (
          <span
            key={text}
            className="pointer-events-none absolute flex items-center gap-2 rounded-full border border-white/10 bg-ink-950/60 px-3.5 py-2 text-[13px] font-semibold text-white backdrop-blur-md"
            style={{ ...style, animation: `bob 4s ease-in-out ${delay} infinite` }}
          >
            <Icon size={14} className="text-marker" />
            {text}
          </span>
        ))}

        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-10 xl:p-12">
          <Link to="/" className="pointer-events-auto w-fit" aria-label="Delta home">
            <DeltaLogo variant="dark" size={36} />
          </Link>

          <div>
            <h1 className="max-w-md font-display text-[40px] font-bold leading-[1.05] tracking-tight text-white xl:text-[44px]">
              Read it once.
              <br />
              Remember it for the exam.
            </h1>
            <p className="mt-6 flex items-center gap-1.5 text-xs text-ink-400">
              Made with
              <Heart size={12} className="fill-rose-ink text-rose-ink" style={{ animation: "heartbeat 1.6s ease-in-out infinite" }} />
            </p>
          </div>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]" style={{ animation: "fade-up .5s ease both" }}>
          <Link to="/" className="mb-10 inline-flex lg:hidden" aria-label="Delta home">
            <DeltaLogo variant="light" size={34} />
          </Link>
          {children}
          <p className="mt-10 flex items-center justify-center gap-1 text-xs text-ink-300 lg:hidden">
            Made with <Heart size={11} className="fill-rose-ink text-rose-ink" />
          </p>
        </div>
      </main>

      <div className={`pointer-events-none fixed inset-0 z-50 bg-paper transition-opacity duration-700 ${veil ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
};

export const AuthField = ({ label, icon: Icon, right, ...props }) => (
  <div>
    <label className="field-label" htmlFor={props.id}>{label}</label>
    <div className="relative">
      {Icon && <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-300" />}
      <input className={`field !py-3 ${Icon ? "!pl-10" : ""} ${right ? "!pr-11" : ""}`} {...props} />
      {right && <div className="absolute right-2 top-1/2 -translate-y-1/2">{right}</div>}
    </div>
  </div>
);

export default AuthShell;
