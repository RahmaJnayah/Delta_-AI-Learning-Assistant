import React from "react";
import { FileText, Plus } from "lucide-react";

const EmptyState = ({
  icon: Icon = FileText,
  onActionClick,
  title = "Nothing here yet",
  description,
  buttonText,
  compact = false,
}) => (
  <div
    className={`flex flex-col items-center justify-center rounded-[20px] border border-dashed border-ink-200 bg-white/60 text-center ${
      compact ? "px-6 py-8" : "px-6 py-14"
    }`}
  >
    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-marker-soft text-ink-800">
      <Icon size={26} />
    </div>
    <h3 className="text-base font-bold">{title}</h3>
    {description && <p className="mt-1.5 max-w-sm text-sm text-ink-400">{description}</p>}
    {buttonText && onActionClick && (
      <button type="button" onClick={onActionClick} className="btn-primary mt-5">
        <Plus size={16} />
        {buttonText}
      </button>
    )}
  </div>
);

export default EmptyState;
