import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Plus, ChevronDown, Briefcase, Users, FileText } from 'lucide-react';
import { Button } from '@/shared/ui/Button';

interface CreateMenuProps {
  onSelectAction: (action: 'project' | 'client' | 'invoice') => void;
  className?: string;
}

const MENU_WIDTH = 256;

export const CreateMenu: React.FC<CreateMenuProps> = ({ onSelectAction, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 56, right: 16 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const minMargin = 8;
    const clampedRight = Math.max(
      minMargin,
      Math.min(window.innerWidth - rect.right, window.innerWidth - MENU_WIDTH - minMargin),
    );
    setCoords({
      top: Math.min(rect.bottom + 8, window.innerHeight - minMargin),
      right: clampedRight,
    });
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePosition();

    const rafId = requestAnimationFrame(() => {
      panelRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    });

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const items = panelRef.current
        ? Array.from(panelRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'))
        : [];
      const activeIdx = items.indexOf(document.activeElement as HTMLButtonElement);

      if (e.key === 'Escape') {
        e.preventDefault();
        closeMenu(true);
      } else if (e.key === 'Tab') {
        closeMenu(false);
      } else if (e.key === 'ArrowDown' && items.length) {
        e.preventDefault();
        items[(activeIdx + 1) % items.length]?.focus();
      } else if (e.key === 'ArrowUp' && items.length) {
        e.preventDefault();
        items[(activeIdx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === 'Home' && items.length) {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === 'End' && items.length) {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    };

    const handleViewportChange = () => updatePosition();

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [isOpen, updatePosition, closeMenu]);

  const handleAction = (action: 'project' | 'client' | 'invoice') => {
    closeMenu(false);
    onSelectAction(action);
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <Button
        ref={triggerRef}
        type="button"
        variant="primary"
        size="sm"
        onClick={() => setIsOpen(prev => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="font-medium whitespace-nowrap"
        icon={<Plus className="h-3.5 w-3.5" />}
        iconRight={
          <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        }
      >
        Create
      </Button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <div
          ref={panelRef}
          role="menu"
          aria-label="Quick create actions"
          style={{
            top: `${coords.top}px`,
            right: `${coords.right}px`,
            width: `${MENU_WIDTH}px`,
            maxWidth: 'calc(100vw - 16px)',
          }}
          className="fixed z-50 rounded-xl border border-border bg-card p-1.5 shadow-lg animate-fade-in select-none"
        >
          <div className="px-3 py-1.5 mb-1 border-b border-border-subtle">
            <p className="text-[11px] font-semibold text-muted-foreground m-0">Quick actions</p>
          </div>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction('project')}
            className="flex items-start gap-3 w-full p-2.5 rounded-lg text-left hover:bg-secondary/70 focus-visible:bg-secondary/70 focus-visible:outline-none transition-colors group cursor-pointer"
          >
            <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0 mt-0.5">
              <Briefcase className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-foreground m-0 leading-tight">New Project</p>
              <p className="text-[11px] text-muted-foreground m-0 leading-snug mt-0.5">Proposals, deliverables & contracts</p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction('client')}
            className="flex items-start gap-3 w-full p-2.5 rounded-lg text-left hover:bg-secondary/70 focus-visible:bg-secondary/70 focus-visible:outline-none transition-colors group cursor-pointer"
          >
            <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0 mt-0.5">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-foreground m-0 leading-tight">New Client</p>
              <p className="text-[11px] text-muted-foreground m-0 leading-snug mt-0.5">Client contacts, GSTIN & billing info</p>
            </div>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleAction('invoice')}
            className="flex items-start gap-3 w-full p-2.5 rounded-lg text-left hover:bg-secondary/70 focus-visible:bg-secondary/70 focus-visible:outline-none transition-colors group cursor-pointer"
          >
            <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors shrink-0 mt-0.5">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-foreground m-0 leading-tight">New Invoice</p>
              <p className="text-[11px] text-muted-foreground m-0 leading-snug mt-0.5">Milestone tax split & UPI receipts</p>
            </div>
          </button>
        </div>,
        document.body
      )}
    </div>
  );
};
