import React from "react";

const PageHeader = ({ title, subtitle, children, icon: Icon }) => (
  <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div className="flex items-start gap-3.5">
      {Icon && (
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ink-900 text-marker">
          <Icon size={21} />
        </div>
      )}
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink-400">{subtitle}</p>}
      </div>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </div>
);

export default PageHeader;
