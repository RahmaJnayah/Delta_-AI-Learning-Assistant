import React from "react";

const ProgressBar = ({ value = 0, tone = "pen", className = "h-2" }) => {
  const colors = { pen: "bg-pen-600", leaf: "bg-leaf-500", marker: "bg-marker", rose: "bg-rose-ink", ink: "bg-ink-900" };
  const v = Math.min(100, Math.max(0, Number(value) || 0));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-ink-100 ${className}`} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-full ${colors[tone]} transition-[width] duration-500`} style={{ width: `${v}%` }} />
    </div>
  );
};

export default ProgressBar;
