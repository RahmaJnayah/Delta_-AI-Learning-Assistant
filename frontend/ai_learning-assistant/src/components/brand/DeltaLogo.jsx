import React from "react";

// Delta mark: a rounded Δ whose base is "highlighted" with the marker yellow.
// variant: "dark" (on ink backgrounds) | "light" (on paper backgrounds)
export const DeltaMark = ({ size = 36, variant = "dark", className = "" }) => {
  const stroke = variant === "dark" ? "#ffffff" : "#172036";
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path d="M11.5 33h25l2.7 5.4a2 2 0 0 1-1.8 2.9H10.6a2 2 0 0 1-1.8-2.9Z" fill="#ffd84d" />
      <path d="M8.6 38.4 22.2 10.6a2 2 0 0 1 3.6 0l13.6 27.8a2 2 0 0 1-1.8 2.9H10.4a2 2 0 0 1-1.8-2.9Z" stroke={stroke} strokeWidth="3.2" strokeLinejoin="round" />
      <circle cx="24" cy="25" r="3" fill={stroke} />
    </svg>
  );
};

const DeltaLogo = ({ variant = "dark", size = 34, showTagline = false, className = "" }) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <DeltaMark size={size} variant={variant} />
    <span className="leading-none">
      <span className={`font-display text-[20px] font-bold tracking-tight ${variant === "dark" ? "text-white" : "text-ink-900"}`}>Delta</span>
      {showTagline && <span className={`mt-1 block text-[11px] font-medium ${variant === "dark" ? "text-ink-400" : "text-ink-400"}`}>Your study companion</span>}
    </span>
  </span>
);

export default DeltaLogo;
