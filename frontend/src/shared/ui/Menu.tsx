import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';

export interface OverflowMenuItem {
  label: string;
  hint?: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * Row-action overflow menu. The panel is portaled + fixed-positioned because
 * Table wraps content in an overflow-auto container that clips absolutes.
 */
export const OverflowMenu: React.FC<{ items: OverflowMenuItem[]; label: string }> = ({ items, label }) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const PANEL_W = 208;

  const getPosition = useCallback(() => {
    const button = btnRef.current;
    if (!button) return null;
    const r = button.getBoundingClientRect();
    const bottomInset = window.innerWidth < 768 ? 112 : 8;
    const availableHeight = Math.max(120, window.innerHeight - bottomInset - 16);
    const panelHeight = Math.min(items.length * 44 + 12, availableHeight);
    const naturalTop = r.bottom + 6;
    const top = naturalTop + panelHeight > window.innerHeight - bottomInset
      ? Math.max(8, r.top - panelHeight - 6)
      : naturalTop;
    const left = Math.max(8, Math.min(r.right - PANEL_W, window.innerWidth - PANEL_W - 8));
    return { top, left };
  }, [items.length]);

  const toggle = () => {
    if (!open && btnRef.current) {
      setPos(getPosition());
    }
    setOpen((v) => !v);
  };

  useEffect(() => {
    if (!open) return;
    // Move focus into the menu so keyboard users do not need to tab past the trigger.
    panelRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    const onDown = (e: MouseEvent) => {
      if (panelRef.current?.contains(e.target as Node) || btnRef.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    const onReposition = () => setPos(getPosition());
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onReposition, true);
    window.addEventListener('resize', onReposition);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onReposition, true);
      window.removeEventListener('resize', onReposition);
    };
  }, [getPosition, open]);

  const onPanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
    items[next]?.focus();
  };
  const panelTop = pos?.top ?? 8;
  const panelLeft = pos?.left ?? Math.max(8, window.innerWidth - PANEL_W - 8);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-lg border border-border bg-transparent text-foreground hover:bg-surface transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          role="menu"
          tabIndex={-1}
          aria-label={label}
          onKeyDown={onPanelKeyDown}
          style={{
            top: panelTop,
            left: panelLeft,
            width: PANEL_W,
            maxHeight: window.innerWidth < 768 ? 'calc(100vh - 128px)' : 'calc(100vh - 16px)',
          }}
          className="fixed z-50 max-h-[calc(100vh-1rem)] overflow-y-auto rounded-xl border border-border bg-card p-1.5 shadow-lg animate-fade-in select-none"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => { setOpen(false); item.onClick(); }}
              className={`flex w-full min-h-[44px] items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                item.danger ? 'text-destructive hover:bg-destructive-subtle' : 'text-foreground hover:bg-surface-raised/80'
              }`}
            >
              {item.icon}
              <span className="flex flex-col min-w-0 leading-tight">
                <span>{item.label}</span>
                {item.hint && (
                  <span className="text-[10.5px] font-normal text-muted-foreground mt-0.5">{item.hint}</span>
                )}
              </span>
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
};

export default OverflowMenu;
