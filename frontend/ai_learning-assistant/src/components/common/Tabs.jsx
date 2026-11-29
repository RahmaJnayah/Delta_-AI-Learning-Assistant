import React from "react";

const Tabs = ({ tabs = [], activeTab, setActiveTab }) => (
  <div className="w-full">
    <div className="-mx-1 overflow-x-auto px-1">
      <nav className="inline-flex min-w-full gap-1 rounded-2xl border border-ink-100 bg-white p-1.5 sm:min-w-0" role="tablist">
        {tabs.map((tab) => {
          const active = activeTab === tab.name;
          const Icon = tab.icon;
          return (
            <button
              key={tab.name}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.name)}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-ink-900 text-white" : "text-ink-500 hover:bg-ink-50 hover:text-ink-900"
              }`}
            >
              {Icon && <Icon size={16} className={active ? "text-marker" : ""} />}
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>

    <div className="pt-6">
      {tabs.map((tab) =>
        tab.name === activeTab ? (
          <div key={tab.name} role="tabpanel">
            {tab.content}
          </div>
        ) : null
      )}
    </div>
  </div>
);

export default Tabs;
