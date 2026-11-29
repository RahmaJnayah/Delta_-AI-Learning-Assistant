import React from "react";

const Spinner = ({ size = "w-8 h-8", color = "text-pen-600", label }) => (
  <div className="flex flex-col items-center justify-center gap-3 py-10" role="status">
    <svg className={`animate-spin ${size} ${color}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-15" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
      <path className="opacity-90" d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
    {label ? <p className="text-sm text-ink-400">{label}</p> : <span className="sr-only">Loading</span>}
  </div>
);

export default Spinner;
