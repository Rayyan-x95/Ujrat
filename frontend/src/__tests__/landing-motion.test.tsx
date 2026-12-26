// @vitest-environment jsdom
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HeroShowcase } from '@/features/landing/components/HeroShowcase';

function mockMatchMedia(reduced: boolean) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes('prefers-reduced-motion: reduce') ? reduced : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

function render() {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(<HeroShowcase hasSession={false} onPrimaryCta={vi.fn()} />);
  });
  const cleanup = () => {
    act(() => root.unmount());
    container.remove();
  };
  const buttonWithText = (text: string) =>
    Array.from(container.querySelectorAll('button')).find((b) => b.textContent?.includes(text));
  return { container, cleanup, buttonWithText };
}

describe('landing hero motion', () => {
  const realMatchMedia = window.matchMedia;

  beforeEach(() => {
    vi.useFakeTimers();
    mockMatchMedia(false);
  });

  afterEach(() => {
    vi.useRealTimers();
    window.matchMedia = realMatchMedia;
  });

  it('auto-plays the workflow preview once and stops on the UPI stage', () => {
    const { container, cleanup, buttonWithText } = render();
    try {
      expect(container.textContent).toContain('Validate GST');

      act(() => { vi.advanceTimersByTime(1100); });
      expect(container.textContent).toContain('Playing product tour…');
      expect(container.textContent).toContain('Agreement');

      act(() => { vi.advanceTimersByTime(1600); });
      expect(container.textContent).toContain('Validate GST');

      act(() => { vi.advanceTimersByTime(1600); });
      expect(container.textContent).toContain('UPI Settlement');

      act(() => { vi.advanceTimersByTime(1400); });
      expect(container.textContent).toContain('UPI Settlement');
      expect(buttonWithText('Take a product tour')).toBeTruthy();
    } finally {
      cleanup();
    }
  });

  it('skips auto-play when prefers-reduced-motion is reduce', () => {
    mockMatchMedia(true);
    const { container, cleanup } = render();
    try {
      act(() => { vi.advanceTimersByTime(6000); });
      expect(container.textContent).not.toContain('Playing product tour…');
      expect(container.textContent).toContain('Validate GST');
    } finally {
      cleanup();
    }
  });

  it('manual stage selection before the delay cancels the auto-play', () => {
    const { container, cleanup, buttonWithText } = render();
    try {
      act(() => { buttonWithText('Direct UPI · ₹0 Fee')?.click(); });
      expect(container.textContent).toContain('UPI Settlement');

      act(() => { vi.advanceTimersByTime(5000); });
      expect(container.textContent).toContain('UPI Settlement');
      expect(container.textContent).not.toContain('Playing product tour…');
    } finally {
      cleanup();
    }
  });

  it('recalculates GST, Export LUT, and TDS with working undo/redo', () => {
    const { container, cleanup, buttonWithText } = render();
    try {
      const tdsSelect = container.querySelector('select[aria-label="TDS deduction"]') as HTMLSelectElement;
      expect(tdsSelect).toBeTruthy();

      act(() => {
        tdsSelect.value = '194J';
        tdsSelect.dispatchEvent(new Event('change', { bubbles: true }));
      });
      // ₹35,000 + 18% GST (₹6,300) - 10% TDS on taxable (₹3,500) = ₹37,800
      expect(container.textContent).toContain('₹37,800');
      expect(container.textContent).toContain('Net receivable');

      const undoBtn = container.querySelector('button[aria-label="Undo demo change"]') as HTMLButtonElement;
      expect(undoBtn.disabled).toBe(false);
      act(() => { undoBtn.click(); });
      expect(container.textContent).toContain('₹41,300');
      expect(container.textContent).not.toContain('Net receivable');

      const redoBtn = container.querySelector('button[aria-label="Redo demo change"]') as HTMLButtonElement;
      act(() => { redoBtn.click(); });
      expect(container.textContent).toContain('₹37,800');

      act(() => { buttonWithText('Export LUT')?.click(); });
      expect(container.textContent).toContain('₹0 (0%)');
      expect(container.textContent).toContain('₹35,000');
    } finally {
      cleanup();
    }
  });

  it('loads a preset client and validates UTR payment verification in UPI view', () => {
    const { container, cleanup, buttonWithText } = render();
    try {
      act(() => { buttonWithText('Clients')?.click(); });
      expect(container.textContent).toContain('Aarav Tech');
      expect(container.textContent).toContain('Nora Media');

      act(() => { buttonWithText('Aarav Tech')?.click(); });
      expect(container.textContent).toContain('Product Consulting Sprint');
      expect(container.textContent).toContain('IGST');

      act(() => { buttonWithText('UPI Ledger')?.click(); });
      expect(container.querySelector('svg')).toBeTruthy();

      const verifyBtn = buttonWithText('Verify UTR & Mark Paid');
      act(() => { verifyBtn?.click(); });
      expect(container.textContent).toContain('Enter 12 digits or tap Sample');

      act(() => { buttonWithText('Sample')?.click(); });
      act(() => { buttonWithText('Verify UTR & Mark Paid')?.click(); });
      expect(container.textContent).toContain('PAID');
      expect(container.textContent).toContain('unlocked');
    } finally {
      cleanup();
    }
  });

  it('progresses through all 4 workflow steps on the progress rail and scroll runway', () => {
    const { container, cleanup } = render();
    const origRaf = window.requestAnimationFrame;
    const origCancelRaf = window.cancelAnimationFrame;
    let rafQueue: FrameRequestCallback[] = [];
    window.requestAnimationFrame = (cb: FrameRequestCallback) => {
      rafQueue.push(cb);
      return rafQueue.length;
    };
    window.cancelAnimationFrame = () => {
      rafQueue = [];
    };
    const flushRaf = () => {
      const pending = rafQueue;
      rafQueue = [];
      pending.forEach((cb) => cb(0));
    };
    const origInnerHeight = window.innerHeight;
    const origScrollY = window.scrollY;
    try {
      const track = container.querySelector('.landing-home-hero-track') as HTMLElement;
      const innerHero = container.querySelector('.landing-home-hero') as HTMLElement;
      expect(track).toBeTruthy();

      // Simulate a pinned 260vh desktop track (900px viewport -> 2340px track -> 1440px scroll distance).
      innerHero.style.position = 'sticky';
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: 900 });
      Object.defineProperty(track, 'offsetHeight', { configurable: true, value: 2340 });
      Object.defineProperty(track, 'getBoundingClientRect', {
        configurable: true,
        value: () => ({ top: 0, bottom: 2340, left: 0, right: 1440, width: 1440, height: 2340 }),
      });
      act(() => {
        window.dispatchEvent(new Event('resize'));
        flushRaf();
      });

      const scrollTo = (y: number) => {
        Object.defineProperty(window, 'scrollY', { configurable: true, value: y });
        act(() => {
          window.dispatchEvent(new Event('scroll'));
          flushRaf();
        });
      };

      // Step 1: Scope (~10% of 1440px)
      scrollTo(150);
      expect(container.textContent).toContain('Agreement');

      // Step 2: GST Invoice (~42% of 1440px)
      scrollTo(605);
      expect(container.textContent).toContain('Validate GST');

      // Step 3: Direct UPI (~70% of 1440px)
      scrollTo(1010);
      expect(container.textContent).toContain('UPI Settlement');
      expect(container.textContent).toContain('AWAITING UPI');

      // Step 4: Paid & Unlocked (~94% of 1440px)
      scrollTo(1355);
      expect(container.textContent).toContain('PAID');
      expect(container.textContent).toContain('All steps complete');
      expect(container.textContent).toContain('unlocked');

      // Click progress step 1 directly to jump back to Scope
      const scopeStepBtn = container.querySelector('.hero-progress-rail button') as HTMLButtonElement;
      act(() => { scopeStepBtn.click(); });
      expect(container.textContent).toContain('Agreement');
    } finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: origInnerHeight });
      Object.defineProperty(window, 'scrollY', { configurable: true, value: origScrollY });
      window.requestAnimationFrame = origRaf;
      window.cancelAnimationFrame = origCancelRaf;
      cleanup();
    }
  });
});
