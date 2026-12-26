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
});
