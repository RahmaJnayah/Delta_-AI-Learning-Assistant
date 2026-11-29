import React from "react";

// Compact KPI tile. `tone` picks the icon well colour.
const tones = {
  pen: "bg-pen-50 text-pen-600",
  leaf: "bg-leaf-50 text-leaf-600",
  marker: "bg-marker-soft text-ink-800",
  ink: "bg-ink-900 text-marker",
  rose: "bg-rose-50 text-rose-ink",
};

const StatCard = ({ label, value, hint, icon: Icon, tone = "pen", highlight = false }) => (
  <div className="tile flex flex-col gap-4 p-5">
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium text-ink-400">{label}</span>
      {Icon && (
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      )}
    </div>
    <div>
      <p className="font-display text-3xl font-bold tabular-nums text-ink-900">
        {highlight ? <span className="marker">{value}</span> : value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-400">{hint}</p>}
    </div>
  </div>
);

export default StatCard;
