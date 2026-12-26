import React from 'react';

interface SettingsLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export const SettingsLayout: React.FC<SettingsLayoutProps> = ({
  children,
  activeTab,
  onTabChange,
}) => {
  const tabs = [
    { id: 'profile',   name: 'Profile & Account' },
    { id: 'banking',   name: 'Banking & UPI' },
    { id: 'branding',  name: 'Branding & GST' },
    { id: 'security',  name: 'Security & Keys' },
    { id: 'data',      name: 'Data & Backup' },
  ];

  return (
    <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
      {/* Sidebar nav */}
      <aside className="w-full lg:w-52 shrink-0 lg:sticky lg:top-20 lg:self-start">
        <nav
          className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0 rounded-xl lg:bg-transparent"
          aria-label="Settings sections"
        >
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative whitespace-nowrap rounded-xl px-3.5 py-2.5 text-[13px] text-left transition-all cursor-pointer lg:w-full ${
                  isActive
                    ? 'bg-card text-foreground font-semibold border border-border shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-surface/70 border border-transparent font-medium'
                }`}
              >
                {/* Active left indicator — only on desktop */}
                {isActive && (
                  <span
                    className="hidden lg:block absolute left-0 inset-y-2 w-[3px] bg-primary rounded-r-full"
                    aria-hidden="true"
                  />
                )}
                <span className="lg:pl-1.5">{tab.name}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Content */}
      <div className="flex-1 max-w-2xl min-w-0">
        {children}
      </div>
    </div>
  );
};

export default SettingsLayout;
