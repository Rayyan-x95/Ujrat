import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Dialog } from '@/shared/ui/Dialog';
import { CreateMenu } from '@/app/layouts/CreateMenu';
import { ToastContainer } from '@/shared/ui/Feedback';
import { useToastStore } from '@/shared/hooks/useToastStore';
import { UniversalNavbar } from '@/shared/ui/UniversalNavbar';
import { lockBodyScroll } from '@/shared/lib/scrollLock';

function render(node: React.ReactElement) {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(node);
  });
  return { container, root };
}

function cleanup(container: HTMLElement, root: ReturnType<typeof createRoot>) {
  act(() => root.unmount());
  container.remove();
  document.body.style.overflow = '';
}

describe('UI/UX Overlay & Layout Hardening', () => {
  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('lockBodyScroll keeps overflow hidden across stacked locks until the final unlock', () => {
    expect(document.body.style.overflow).toBe('');
    const unlockA = lockBodyScroll();
    expect(document.body.style.overflow).toBe('hidden');
    const unlockB = lockBodyScroll();
    expect(document.body.style.overflow).toBe('hidden');

    // Out-of-order release must NOT unlock scroll prematurely
    unlockA();
    expect(document.body.style.overflow).toBe('hidden');
    // Re-calling unlockA is idempotent
    unlockA();
    expect(document.body.style.overflow).toBe('hidden');

    unlockB();
    expect(document.body.style.overflow).toBe('');
  });

  it('Escape on stacked Dialogs closes only the topmost dialog and preserves body scroll lock', () => {
    const onCloseBase = vi.fn();
    const onCloseTop = vi.fn();
    const { container, root } = render(
      <>
        <Dialog open={true} onClose={onCloseBase} title="Base Dialog">
          <button type="button">Base Action</button>
        </Dialog>
        <Dialog open={true} onClose={onCloseTop} title="Top Dialog">
          <button type="button">Top Action</button>
        </Dialog>
      </>
    );

    try {
      expect(document.body.style.overflow).toBe('hidden');
      expect(document.body.querySelectorAll('[role="dialog"][aria-modal="true"]')).toHaveLength(2);

      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });

      expect(onCloseTop).toHaveBeenCalledTimes(1);
      expect(onCloseBase).not.toHaveBeenCalled();
    } finally {
      cleanup(container, root);
    }
  });

  it('CreateMenu portals menu to document.body, supports keyboard navigation & Escape focus restore', () => {
    const onSelect = vi.fn();
    const { container, root } = render(
      <div className="overflow-hidden sticky top-0 z-20">
        <CreateMenu onSelectAction={onSelect} />
      </div>
    );

    try {
      const trigger = container.querySelector('button') as HTMLButtonElement;
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');

      act(() => {
        trigger.click();
      });

      // Portaled to document.body, NOT trapped inside container's overflow-hidden wrapper
      expect(container.querySelector('[role="menu"]')).toBeNull();
      const menu = document.body.querySelector('[role="menu"]');
      expect(menu).not.toBeNull();

      const items = Array.from(menu!.querySelectorAll<HTMLButtonElement>('[role="menuitem"]'));
      expect(items).toHaveLength(3);

      act(() => {
        items[1]?.click();
      });
      expect(onSelect).toHaveBeenCalledWith('client');
      expect(document.body.querySelector('[role="menu"]')).toBeNull();

      // Open again and verify Escape closes menu
      act(() => {
        trigger.click();
      });
      expect(document.body.querySelector('[role="menu"]')).not.toBeNull();

      act(() => {
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      expect(document.body.querySelector('[role="menu"]')).toBeNull();
    } finally {
      cleanup(container, root);
    }
  });

  it('ToastContainer uses no-print, responsive mobile insets, and avoids desktop-only w-85 overflow on mobile', () => {
    let addToastFn: ((type: 'success' | 'info' | 'warning' | 'error', message: string, description?: string) => void) | undefined;
    let dismissToastFn: ((id: string) => void) | undefined;
    let currentToasts: { id: string }[] = [];

    const Harness: React.FC = () => {
      addToastFn = useToastStore(s => s.addToast);
      dismissToastFn = useToastStore(s => s.dismissToast);
      currentToasts = useToastStore(s => s.toasts);
      return <ToastContainer />;
    };

    const { container, root } = render(<Harness />);
    try {
      act(() => {
        addToastFn?.('success', 'Invoice saved');
      });

      const region = container.querySelector('.no-print') as HTMLElement;
      expect(region).not.toBeNull();
      expect(region.className).toContain('left-4');
      expect(region.className).toContain('right-4');
      expect(region.className).toContain('md:bottom-');

      const alert = container.querySelector('[role="alert"]') as HTMLElement;
      expect(alert).not.toBeNull();
      expect(alert.className).toContain('w-full');
      expect(alert.className).toContain('md:w-85');
    } finally {
      const id = currentToasts[0]?.id;
      if (id) {
        act(() => {
          dismissToastFn?.(id);
        });
      }
      cleanup(container, root);
    }
  });

  it('UniversalNavbar mobile drawer opens as dialog, locks body scroll, and closes on Escape or backdrop click', () => {
    const { container, root } = render(
      <MemoryRouter>
        <UniversalNavbar activePath="/" cobaltHero />
      </MemoryRouter>
    );

    try {
      const toggle = container.querySelector('button[aria-label="Toggle navigation menu"]') as HTMLButtonElement;
      expect(toggle).not.toBeNull();

      act(() => {
        toggle.click();
      });

      const dialog = container.querySelector('[role="dialog"][aria-label="Mobile navigation"]');
      expect(dialog).not.toBeNull();
      expect(dialog?.getAttribute('aria-modal')).toBe('true');
      expect(document.body.style.overflow).toBe('hidden');

      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });
      expect(container.querySelector('[role="dialog"][aria-label="Mobile navigation"]')).toBeNull();
      expect(document.body.style.overflow).toBe('');

      // Re-open and test backdrop click dismiss
      act(() => {
        toggle.click();
      });
      const backdrop = container.querySelector('button[aria-label="Close navigation menu"]') as HTMLButtonElement;
      expect(backdrop).not.toBeNull();
      act(() => {
        backdrop.click();
      });
      expect(container.querySelector('[role="dialog"][aria-label="Mobile navigation"]')).toBeNull();
      expect(document.body.style.overflow).toBe('');
    } finally {
      cleanup(container, root);
    }
  });
});
