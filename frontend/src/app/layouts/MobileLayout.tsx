import React, { useState, useEffect, useRef } from 'react';
import { 
  LayoutDashboard,
  Users, 
  Briefcase, 
  FileText, 
  CreditCard, 
  Settings,
  MessageSquareHeart,
  Search, 
  Menu, 
  X, 
  Plus, 
  UserPlus, 
  FolderPlus, 
  FilePlus, 
  ChevronRight,
} from 'lucide-react';
import { lockBodyScroll } from '@/shared/lib/scrollLock';
import { Avatar } from '@/shared/ui/Containers';
import { UjratLogo } from '@/shared/ui/UjratLogo';
import { CommandPalette } from './CommandPalette';

export interface MobileNavItem {
  id: string;
  name: string;
  icon: React.ElementType;
  badge?: number | string;
}

export const MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects',  name: 'Projects',  icon: Briefcase },
  { id: 'clients',   name: 'Clients',   icon: Users },
  { id: 'invoices',  name: 'Invoices',  icon: FileText },
  { id: 'payments',  name: 'Payments',  icon: CreditCard },
  { id: 'settings',  name: 'Settings',  icon: Settings },
  { id: 'feedback',  name: 'Feedback',  icon: MessageSquareHeart },
];

export interface MobileLayoutProps {
  children: React.ReactNode;
  currentView: string;
  onViewChange: (view: string) => void;
  pageTitle?: string;
  breadcrumbs?: string[];
  user?: {
    email?: string;
    user_metadata?: { full_name?: string };
  };
  workspaceId: string;
  profileId: string;
  onQuickAction?: ((actionType: 'client' | 'project' | 'invoice') => void) | undefined;
}

export const MobileLayout: React.FC<MobileLayoutProps> = ({
  children,
  currentView,
  onViewChange,
  pageTitle = 'Dashboard',
  breadcrumbs = [],
  user,
  workspaceId,
  profileId,
  onQuickAction,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [fabOpen, setFabOpen] = useState(false);
  const [fabHidden, setFabHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const fabRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);

  // FAB hide-on-scroll: slide away when scrolling down past the dock, show on scroll up.
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const prev = lastScrollYRef.current;
      if (y > prev && y > 120) {
        setFabHidden(true);
        setFabOpen(false);
      } else if (y < prev) {
        setFabHidden(false);
      }
      lastScrollYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Freelancer';
  const userEmail = user?.email || '';

  // Close FAB on outside click or navigation
  useEffect(() => {
    setFabOpen(false);
    setDrawerOpen(false);
  }, [currentView]);

  // Close FAB speed dial on outside click or Escape
  useEffect(() => {
    if (!fabOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (fabRef.current && !fabRef.current.contains(e.target as Node)) {
        setFabOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFabOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fabOpen]);

  // Drawer Escape + body scroll lock (mirrors CommandPalette Escape handling)
  useEffect(() => {
    if (!drawerOpen) return;
    const unlock = lockBodyScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      const openModals = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      if (openModals.length && openModals[openModals.length - 1] !== drawerRef.current) {
        return;
      }
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      unlock();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleNavClick = (viewId: string) => {
    onViewChange(viewId);
    setDrawerOpen(false);
  };

  const handleQuickAction = (action: 'client' | 'project' | 'invoice') => {
    setFabOpen(false);
    if (onQuickAction) {
      onQuickAction(action);
    } else {
      if (action === 'client') onViewChange('clients');
      else if (action === 'project') onViewChange('projects');
      else if (action === 'invoice') onViewChange('invoices');
    }
  };

  return (
    <div className="flex flex-col min-h-screen min-h-[100dvh] bg-background text-foreground select-none md:hidden">
      {/* ─── Mobile Header ─────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-30 min-h-14 flex items-center justify-between px-4 bg-background/95 backdrop-blur-md border-b border-border pt-[env(safe-area-inset-top,0px)]">
        {/* Left: Brand & Menu Trigger */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            onClick={() => setDrawerOpen(true)}
            className="flex h-11 w-11 items-center justify-center -ml-1.5 rounded-lg hover:bg-surface text-muted-foreground active:scale-95 transition-transform cursor-pointer"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5.5 w-5.5 text-foreground" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <UjratLogo size={24} />
            <div className="min-w-0">
              <h1 className="text-[14px] font-display font-semibold text-foreground m-0 truncate leading-tight">
                {pageTitle}
              </h1>
              {breadcrumbs.length > 0 && (
                <p className="text-[10px] text-muted-foreground m-0 truncate font-medium">
                  {breadcrumbs.join(' / ')}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right: Quick Tools */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(true)}
            className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-surface text-muted-foreground hover:text-foreground active:scale-95 transition-transform cursor-pointer"
            aria-label="Search workspace (Ctrl+K)"
            title="Search"
          >
            <Search className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      {/* ─── Mobile Scrollable Body ─────────────────────────────────────────── */}
      <main className="flex-1 min-w-0 px-4 py-4 pb-32">
        <div className="w-full mx-auto animate-fade-in space-y-4">
          {children}
        </div>
      </main>

      {/* ─── Floating Action Button (FAB) Speed Dial ────────────────────────── */}
      <div
        ref={fabRef}
        data-testid="fab-container"
        className={`fixed bottom-[72px] right-4 z-40 flex flex-col items-end gap-2.5 transition-all duration-200 ${
          fabHidden ? 'translate-y-[calc(100%+72px)] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        {fabOpen && (
          <div className="flex flex-col items-end gap-2 animate-scale-in">
            <button
              onClick={() => handleQuickAction('client')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-raised border border-border shadow-md text-[12px] font-semibold text-foreground hover:bg-surface active:scale-95 transition cursor-pointer"
            >
              <UserPlus className="h-4 w-4 text-primary" />
              <span>New Client</span>
            </button>
            <button
              onClick={() => handleQuickAction('project')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-raised border border-border shadow-md text-[12px] font-semibold text-foreground hover:bg-surface active:scale-95 transition cursor-pointer"
            >
              <FolderPlus className="h-4 w-4 text-primary" />
              <span>New Project</span>
            </button>
            <button
              onClick={() => handleQuickAction('invoice')}
              className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-surface-raised border border-border shadow-md text-[12px] font-semibold text-foreground hover:bg-surface active:scale-95 transition cursor-pointer"
            >
              <FilePlus className="h-4 w-4 text-primary" />
              <span>New Invoice</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setFabOpen(prev => !prev)}
          aria-expanded={fabOpen}
          aria-haspopup="menu"
          className={`h-12 w-12 rounded-full shadow-lg flex items-center justify-center transition-transform active:scale-90 cursor-pointer ${
            fabOpen ? 'rotate-45 bg-destructive text-destructive-foreground' : 'bg-[#13161B] text-white'
          }`}
          aria-label={fabOpen ? 'Close quick actions' : 'Quick action menu'}
        >
          <Plus className="h-6 w-6" strokeWidth={2.5} />
        </button>
      </div>

      {/* ─── Mobile Navigation Bar (Bottom Dock) ────────────────────────────── */}
      <nav
        className="fixed bottom-0 inset-x-0 min-h-16 bg-background/92 backdrop-blur-md border-t border-border z-30 flex items-center justify-around px-2 pb-[env(safe-area-inset-bottom,0px)]"
        aria-label="Mobile Bottom Navigation"
      >
        {MOBILE_NAV_ITEMS.slice(0, 5).map(item => {
          const Icon = item.icon;
          const isActive = currentView === item.id || (item.id === 'projects' && currentView === 'project-details');
          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item.id)}
              aria-label={item.name}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-1 flex-col items-center justify-center py-1 gap-1 transition duration-150 active:scale-90 cursor-pointer ${
                isActive ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
              }`}
              style={{ minHeight: '48px' }}
            >
              <div className="relative flex items-center justify-center">
                <Icon className={`h-5 w-5 ${isActive ? 'scale-110' : ''}`} strokeWidth={isActive ? 2.3 : 1.75} />
                {item.badge && (
                  <span className="absolute -top-1 -right-2 h-4 min-w-[16px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center leading-none">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="hidden min-[360px]:block text-[11px] tracking-tight truncate max-w-[56px]">{item.name}</span>
              {isActive && (
                <span className="absolute top-0 w-8 h-0.5 bg-primary rounded-full animate-fade-in" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </nav>

      {/* ─── Mobile Navigation Drawer ───────────────────────────────────────── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Close navigation drawer"
            className="fixed inset-0 bg-overlay/60 backdrop-blur-xs transition-opacity animate-fade-in cursor-default"
            onClick={() => setDrawerOpen(false)}
          />

          {/* Drawer Body */}
          <aside ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation drawer" className="relative flex w-72 max-w-[85vw] flex-col bg-[#1947d8] text-white border-r border-white/15 shadow-xl animate-slide-up z-10">
            {/* Drawer Header */}
            <div className="flex h-14 items-center justify-between px-4 border-b border-white/15 shrink-0">
              <UjratLogo size={26} showText forceDark />
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Workspace & Navigation Links */}
            <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
              <div>
                <p className="px-3 text-[11px] font-semibold text-white/75 mb-2">
                  Navigation
                </p>
                <nav className="space-y-1">
                  {MOBILE_NAV_ITEMS.map(item => {
                    const Icon = item.icon;
                    const isActive = currentView === item.id || (item.id === 'projects' && currentView === 'project-details');
                    return (
                      <button
                        key={item.id}
                        onClick={() => handleNavClick(item.id)}
                        className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-[13px] font-medium transition cursor-pointer ${
                          isActive
                            ? 'bg-white text-[#1947d8] font-semibold'
                            : 'text-white/80 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon className={`h-4.5 w-4.5 ${isActive ? 'text-[#1947d8]' : 'text-white/65'}`} />
                          <span>{item.name}</span>
                        </div>
                        <ChevronRight className="h-4 w-4 text-white/45" />
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            {/* Profile Footer */}
            <div className="p-4 border-t border-white/15 bg-[#143bb7] shrink-0 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Avatar name={userName} size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-semibold text-white truncate m-0 leading-tight">
                      {userName}
                    </p>
                    <p className="text-[11px] font-mono text-white/75 truncate m-0 leading-tight mt-0.5">
                      {userEmail}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ─── Command Palette ───────────────────────────────────────────────── */}
      {commandPaletteOpen && (
        <CommandPalette
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          workspaceId={workspaceId}
          profileId={profileId}
        />
      )}
    </div>
  );
};

export default MobileLayout;
