import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { lockBodyScroll } from '@/shared/lib/scrollLock';
import { useClients } from '@/features/clients';
import { useProjects } from '@/features/projects';
import { useDebouncedValue } from '@/shared/hooks/useDebouncedValue';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  workspaceId: string;
  profileId: string;
}

interface CommandItem {
  id: string;
  category: 'Navigation' | 'Actions' | 'Clients' | 'Projects';
  title: string;
  subtitle?: string;
  action: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  workspaceId,
  profileId,
}) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const debouncedSearch = useDebouncedValue(search);
  const { clients } = useClients(workspaceId, profileId, { pageSize: 100, search: debouncedSearch || undefined, enabled: open });
  const { projects } = useProjects(workspaceId, profileId, { pageSize: 100, search: debouncedSearch || undefined, enabled: open });

  const overlayRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const unlock = lockBodyScroll();
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setSearch('');
    setSelectedIndex(0);
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 50);
    return () => {
      window.clearTimeout(focusTimer);
      unlock();
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  // Build the list of commands
  const defaultCommands: CommandItem[] = [
    {
      id: 'nav-dashboard',
      category: 'Navigation',
      title: 'Go to Dashboard',
      subtitle: 'View key metrics and attention pipeline',
      action: () => {
        void navigate('/dashboard');
        onClose();
      },
    },
    {
      id: 'nav-clients',
      category: 'Navigation',
      title: 'Go to Clients',
      subtitle: 'Manage client details and contacts',
      action: () => {
        void navigate('/clients');
        onClose();
      },
    },
    {
      id: 'nav-projects',
      category: 'Navigation',
      title: 'Go to Projects',
      subtitle: 'Track active, lead, and complete projects',
      action: () => {
        void navigate('/projects');
        onClose();
      },
    },
    {
      id: 'nav-invoices',
      category: 'Navigation',
      title: 'Go to Invoices',
      subtitle: 'Review GST compliance and invoice status',
      action: () => {
        void navigate('/invoices');
        onClose();
      },
    },
    {
      id: 'nav-payments',
      category: 'Navigation',
      title: 'Go to Payments',
      subtitle: 'Verify UPI payments and transactions',
      action: () => {
        void navigate('/payments');
        onClose();
      },
    },
    {
      id: 'nav-settings',
      category: 'Navigation',
      title: 'Go to Settings',
      subtitle: 'Configure GST settings, UPI ID, and profiles',
      action: () => {
        void navigate('/settings');
        onClose();
      },
    },
    {
      id: 'nav-feedback',
      category: 'Navigation',
      title: 'Give Feedback',
      subtitle: 'Share suggestions, bugs, or product feedback',
      action: () => {
        void navigate('/feedback');
        onClose();
      },
    },
    {
      id: 'action-create-project',
      category: 'Actions',
      title: 'Create New Project',
      subtitle: 'Draft milestone deliverables & proposals',
      action: () => {
        void navigate('/projects?create=true');
        onClose();
      },
    },
    {
      id: 'action-create-client',
      category: 'Actions',
      title: 'Create New Client',
      subtitle: 'Add client profile & billing details',
      action: () => {
        void navigate('/clients?create=true');
        onClose();
      },
    },
    {
      id: 'action-create-invoice',
      category: 'Actions',
      title: 'Create New Invoice',
      subtitle: 'Generate compliant milestone invoice',
      action: () => {
        void navigate('/invoices?create=true');
        onClose();
      },
    },
  ];

  const clientCommands: CommandItem[] = (clients || []).map(client => ({
    id: `client-${client.id}`,
    category: 'Clients',
    title: client.name,
    subtitle: client.company ? `Client at ${client.company}` : 'Client',
    action: () => {
      void navigate('/clients'); // Focuses clients template
      onClose();
    },
  }));

  const projectCommands: CommandItem[] = (projects || []).map(proj => ({
    id: `project-${proj.id}`,
    category: 'Projects',
    title: proj.name,
    subtitle: `Budget: ₹${(proj.budget ?? 0).toLocaleString('en-IN')} • Status: ${proj.status}`,
    action: () => {
      void navigate(`/projects/${proj.id}`);
      onClose();
    },
  }));

  const allItems = [...defaultCommands, ...clientCommands, ...projectCommands];

  const filteredItems = allItems.filter(item => {
    const term = search.toLowerCase().trim();
    if (!term) return true;
    return (
      item.title.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term) ||
      (item.subtitle && item.subtitle.toLowerCase().includes(term))
    );
  });
  // Render/nav only the first screenful; the full list stays in the count.
  const visibleItems = filteredItems.slice(0, 50);

  // Handle arrow key navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!open) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (visibleItems.length ? (prev + 1) % visibleItems.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (visibleItems.length ? (prev - 1 + visibleItems.length) % visibleItems.length : 0));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (visibleItems[selectedIndex]) {
          visibleItems[selectedIndex].action();
        }
      } else if (e.key === 'Escape') {
        const openModals = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
        if (openModals.length && openModals[openModals.length - 1] !== dialogRef.current) {
          return;
        }
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, selectedIndex, visibleItems, onClose]);

  // Adjust scroll when selection changes
  useEffect(() => {
    if (listRef.current) {
      const selectedEl = listRef.current.children[selectedIndex] as HTMLElement;
      if (selectedEl) {
        const listHeight = listRef.current.clientHeight;
        const elemTop = selectedEl.offsetTop;
        const elemHeight = selectedEl.clientHeight;
        const currentScroll = listRef.current.scrollTop;

        if (elemTop < currentScroll) {
          listRef.current.scrollTop = elemTop;
        } else if (elemTop + elemHeight > currentScroll + listHeight) {
          listRef.current.scrollTop = elemTop + elemHeight - listHeight;
        }
      }
    }
  }, [selectedIndex]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div ref={overlayRef} className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[15vh] px-4 backdrop-blur-[3px] animate-fade-in" style={{ backgroundColor: 'hsl(var(--overlay) / 0.62)' }}>
      <button type="button" tabIndex={-1} aria-label="Close command palette" className="absolute inset-0 h-full w-full cursor-default" onClick={onClose} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search workspace"
        className="relative z-10 w-full max-w-[540px] bg-card border border-border shadow-dialog rounded-xl flex flex-col max-h-[min(440px,calc(100dvh-2rem))] overflow-hidden animate-scale-in"
      >
        {/* Search header */}
        <div className="flex items-center px-3.5 border-b border-border-subtle shrink-0">
          <svg className="h-4.5 w-4.5 text-muted-foreground shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search workspace..."
            value={search}
            onChange={e => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            className="w-full h-11 pl-2.5 pr-3 text-body bg-transparent text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50"
          />
          <span className="text-[10px] font-bold text-muted-foreground border border-border px-1.5 py-0.5 rounded bg-surface select-none shrink-0 font-mono">
            Esc
          </span>
        </div>

        {/* Results list */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto py-2 divide-y divide-transparent"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-small text-muted-foreground select-none">
              No results found for "{search}"
            </div>
          ) : (
            visibleItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              // Show category header if it's the first item of this category
              const showCategory = idx === 0 || visibleItems[idx - 1]?.category !== item.category;

              return (
                <div key={item.id} className="flex flex-col">
                  {showCategory && (
                    <div className="px-5 pt-3 pb-1 text-[11px] font-semibold text-muted-foreground select-none">
                      {item.category}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => void item.action()}
                    className={`mx-2 flex w-[calc(100%-1rem)] items-center justify-between rounded-lg px-3 py-2.5 cursor-pointer select-none transition-colors text-left border-0 bg-transparent ${
                      isSelected
                        ? 'bg-primary/10 text-primary'
                        : 'text-foreground hover:bg-surface'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className={`text-small font-medium m-0 ${isSelected ? 'text-primary font-semibold' : 'text-foreground'}`}>
                        {item.title}
                      </p>
                      {item.subtitle && (
                        <p className={`text-[11px] mt-0.5 m-0 truncate ${isSelected ? 'text-primary/70' : 'text-muted-foreground'}`}>
                          {item.subtitle}
                        </p>
                      )}
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-3.5 py-2.5 border-t border-border-subtle bg-surface/50 text-[11px] text-muted-foreground flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-3">
            <span>
              Use <kbd className="font-semibold font-mono">↑↓</kbd> to navigate
            </span>
            <span>
              <kbd className="font-semibold font-mono">Enter</kbd> to select
            </span>
          </div>
          <span>
            {filteredItems.length} {filteredItems.length === 1 ? 'item' : 'items'} available
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
};
