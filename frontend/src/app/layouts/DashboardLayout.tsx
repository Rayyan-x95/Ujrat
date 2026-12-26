import React, { useState, useEffect, useCallback, memo } from 'react';
import {
  LayoutDashboard,
  Briefcase,
  Users,
  FileText,
  CreditCard,
  Settings,
  MessageSquareHeart,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useIsMobile } from '@/shared/hooks/useIsMobile';
import { Avatar } from '@/shared/ui/Containers';
import { CommandPalette } from './CommandPalette';
import { MobileLayout } from './MobileLayout';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { CreateMenu } from './CreateMenu';

interface NavItem {
  id: string;
  name: string;
  icon: React.ElementType;
  section: 'Practice' | 'Finance' | 'Workspace';
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, section: 'Practice' },
  { id: 'projects',  name: 'Projects',  icon: Briefcase,       section: 'Practice' },
  { id: 'clients',   name: 'Clients',   icon: Users,           section: 'Practice' },
  { id: 'invoices',  name: 'Invoices',  icon: FileText,        section: 'Finance' },
  { id: 'payments',  name: 'Payments',  icon: CreditCard,         section: 'Finance' },
  { id: 'settings',  name: 'Settings',  icon: Settings,           section: 'Workspace' },
  { id: 'feedback',  name: 'Feedback',  icon: MessageSquareHeart, section: 'Workspace' },
];

// ─── NavButton extracted + memoized ──────────────────────────────────────────
interface NavButtonProps {
  item: NavItem;
  isActive: boolean;
  expanded: boolean;
  mobile?: boolean;
  onViewChange: (id: string) => void;
  onMobileClose?: () => void;
}

const NavButton = memo(({ item, isActive, expanded, mobile = false, onViewChange, onMobileClose }: NavButtonProps) => {
  const Icon = item.icon;
  return (
    <button
      type="button"
      onClick={() => { onViewChange(item.id); if (mobile && onMobileClose) onMobileClose(); }}
      title={expanded ? undefined : item.name}
      aria-current={isActive ? 'page' : undefined}
      className={`group relative flex items-center rounded-xl text-[13px] font-medium transition-all duration-150 cursor-pointer ${
        expanded || mobile
          ? 'w-full justify-between px-3 py-2'
          : 'h-10 w-10 mx-auto justify-center'
      } ${
        isActive
          ? 'bg-primary-subtle text-primary font-semibold border border-primary/15'
          : 'text-muted-foreground hover:text-foreground hover:bg-surface border border-transparent'
      }`}
    >
      {isActive && (
        <span className="absolute left-0 inset-y-2.5 w-[3px] rounded-r-full bg-primary" aria-hidden="true" />
      )}
      <div className={`flex items-center min-w-0 ${expanded || mobile ? 'gap-2.5' : 'justify-center'}`}>
        <Icon
          className={`h-4 w-4 shrink-0 transition-colors ${isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'}`}
          strokeWidth={isActive ? 2.1 : 1.75}
        />
        {(expanded || mobile) && (
          <span className="truncate">{item.name}</span>
        )}
      </div>
      {(expanded || mobile) && item.badge && (
        <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full bg-primary-subtle text-primary border border-primary/20">
          {item.badge}
        </span>
      )}
    </button>
  );
});
NavButton.displayName = 'NavButton';

interface DashboardLayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
  breadcrumbs: string[];
  user?: any;
  workspaceId: string;
  profileId: string;
  onQuickAction?: (actionType: 'client' | 'project' | 'invoice') => void;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  children,
  currentView,
  onViewChange,
  breadcrumbs,
  user,
  workspaceId,
  profileId,
  onQuickAction,
}) => {
  const isMobile = useIsMobile(768);
  const [expanded, setExpanded] = useState(() => {
    try {
      const saved = localStorage.getItem('ujrat_sidebar_expanded');
      return saved !== 'false';
    } catch {
      return true;
    }
  });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const handleQuickAction = useCallback((action: 'project' | 'client' | 'invoice') => {
    if (onQuickAction) {
      onQuickAction(action);
    } else {
      if (action === 'project') onViewChange('projects');
      else if (action === 'client') onViewChange('clients');
      else if (action === 'invoice') onViewChange('invoices');
    }
  }, [onQuickAction, onViewChange]);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Freelancer';
  const userEmail = user?.email || 'user@ujrat.in';
  const pageTitle = currentView === 'dashboard' ? 'Dashboard' : (breadcrumbs[breadcrumbs.length - 1] || 'Workspace');

  useEffect(() => {
    try {
      localStorage.setItem('ujrat_sidebar_expanded', String(expanded));
    } catch {
      // ignore storage errors
    }
  }, [expanded]);

  // Handle Ctrl+K globally (desktop only; ignore when another modal dialog is active)
  useEffect(() => {
    if (isMobile) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (!commandPaletteOpen && document.querySelector('[role="dialog"][aria-modal="true"]')) {
          return;
        }
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobile, commandPaletteOpen]);

  const handleExpandSidebar = useCallback(() => setExpanded(true), []);
  const handleCollapseSidebar = useCallback(() => setExpanded(false), []);
  const handleOpenCommandPalette = useCallback(() => setCommandPaletteOpen(true), []);
  const handleCloseCommandPalette = useCallback(() => setCommandPaletteOpen(false), []);

  // Delegate mobile viewport rendering to dedicated MobileLayout
  if (isMobile) {
    return (
      <MobileLayout
        currentView={currentView}
        onViewChange={onViewChange}
        pageTitle={pageTitle}
        breadcrumbs={breadcrumbs}
        user={user}
        workspaceId={workspaceId}
        profileId={profileId}
        onQuickAction={onQuickAction}
      >
        {children}
      </MobileLayout>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans print:block print:min-h-0 print:bg-white">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex print:hidden flex-col shrink-0 sticky top-0 h-screen z-30 bg-card border-r border-border transition-[width] duration-200 ease-out select-none ${
          expanded ? 'w-56' : 'w-16'
        }`}
      >
        {/* Sidebar Header */}
        <div className={`flex h-14 items-center shrink-0 border-b border-border-subtle ${
          expanded ? 'justify-between px-3.5' : 'justify-center px-0'
        }`}>
          <UjratLogo size={22} showText={expanded} />
          {expanded && (
            <button
              type="button"
              onClick={handleCollapseSidebar}
              className="h-7.5 w-7.5 flex items-center justify-center rounded-lg hover:bg-surface text-muted-foreground hover:text-foreground cursor-pointer transition-colors shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Global Search shortcut trigger */}
        <div className="pt-3 pb-2 shrink-0">
          {expanded ? (
            <div className="px-3">
              <button
                type="button"
                onClick={handleOpenCommandPalette}
                className="flex h-9 items-center justify-between w-full rounded-lg border border-border bg-surface/65 hover:border-foreground/20 px-3 text-left text-[12.5px] text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" strokeWidth={2} />
                  <span className="truncate">Search...</span>
                </div>
                <span className="kbd-badge shrink-0 text-[10px]">
                  ⌘K
                </span>
              </button>
            </div>
          ) : (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={handleOpenCommandPalette}
                title="Search (⌘K)"
                aria-label="Search"
                className="h-10 w-10 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-surface transition-colors cursor-pointer"
              >
                <Search className="h-4.5 w-4.5 shrink-0" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>

        {/* Sidebar Navigation */}
        <nav aria-label="Primary navigation" className={`flex-1 py-2 space-y-4 overflow-y-auto ${expanded ? 'px-3' : 'px-2'}`}>
          {(['Practice', 'Finance', 'Workspace'] as const).map((group) => {
            const groupItems = NAV_ITEMS.filter((i) => i.section === group);
            return (
              <div key={group} className="space-y-0.5">
                {expanded && (
                  <p className="px-3 pb-1 text-[12px] font-semibold text-muted-foreground/80 m-0">
                    {group}
                  </p>
                )}
                {groupItems.map((item) => {
                  const isActive =
                    (item.id === 'dashboard' && currentView === 'dashboard') ||
                    (item.id === 'invoices' && currentView === 'invoices') ||
                    (item.id === 'clients' && currentView === 'clients') ||
                    (item.id === 'payments' && currentView === 'payments') ||
                    (item.id === 'settings' && currentView === 'settings') ||
                    (item.id === 'feedback' && currentView === 'feedback') ||
                    (item.id === 'projects' && (currentView === 'projects' || currentView === 'project-details'));
                  return (
                    <NavButton
                      key={item.id}
                      item={item}
                      isActive={isActive}
                      expanded={expanded}
                      onViewChange={onViewChange}
                    />
                  );
                })}
              </div>
            );
          })}

          {/* Collapsed Expand Toggle */}
          {!expanded && (
            <div className="pt-2 border-t border-border-subtle mt-2 flex justify-center">
              <button
                type="button"
                onClick={handleExpandSidebar}
                className="h-10 w-10 flex items-center justify-center rounded-lg hover:bg-surface text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                title="Expand sidebar"
                aria-label="Expand sidebar"
              >
                <ChevronRight className="h-4.5 w-4.5" strokeWidth={1.75} />
              </button>
            </div>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className={`shrink-0 border-t border-border-subtle bg-surface/40 ${expanded ? 'p-3' : 'p-2 flex flex-col items-center'}`}>
          <button
            type="button"
            onClick={() => onViewChange('settings')}
            aria-label="Open workspace settings"
            title={expanded ? 'Open settings' : `${userName} — Settings`}
            className={`flex items-center rounded-lg text-left transition-colors cursor-pointer ${
              expanded
                ? 'w-full gap-2.5 p-1.5 hover:bg-surface'
                : 'h-10 w-10 justify-center hover:bg-surface'
            }`}
          >
            <Avatar name={userName} size="sm" />
            {expanded && (
              <div className="min-w-0 animate-fade-in">
                <p className="text-[12px] font-semibold text-foreground truncate m-0 leading-tight">{userName}</p>
                <p className="text-[11px] text-muted-foreground truncate m-0 leading-tight mt-0.5">{userEmail}</p>
              </div>
            )}
          </button>
        </div>
      </aside>

      {/* Main content viewport column */}
      <div className="flex-1 flex flex-col min-w-0 transition duration-200">
        {/* Sticky Page Header */}
        <header className="sticky top-0 z-20 h-14 flex print:hidden items-center justify-between px-5 md:px-8 bg-background/88 backdrop-blur-md border-b border-border">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[12.5px] font-medium text-muted-foreground truncate">
              Ujrat
            </span>
            <span className="text-muted-foreground/45 text-xs">/</span>
            <span className="font-display text-[13.5px] font-semibold text-foreground truncate select-none tracking-[-0.01em]">
              {pageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <CreateMenu onSelectAction={handleQuickAction} />
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 px-4 md:px-8 py-6 md:py-8 pb-24 md:pb-8 bg-background print:p-0 print:bg-white">
          <div className="page-container mx-auto animate-slide-up print:max-w-none print:animate-none">
            {children}
          </div>
        </main>
      </div>

      {/* Command Palette */}
      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          onClose={handleCloseCommandPalette}
          workspaceId={workspaceId}
          profileId={profileId}
        />
      )}
    </div>
  );
};

export default DashboardLayout;
