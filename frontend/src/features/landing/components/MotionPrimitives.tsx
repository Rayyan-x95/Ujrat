import React, { useEffect, useRef, useState } from 'react';

interface RevealProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

/**
 * Lightweight GPU-composited scroll-triggered choreography.
 * Starts visible on SSR/prerender and static snapshots; on client mount,
 * elements below the viewport fold arm for an expo-out entrance via IntersectionObserver
 * and automatically respect prefers-reduced-motion.
 */
export const Reveal: React.FC<RevealProps> = ({
  children,
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'visible' | 'hidden'>('visible');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof IntersectionObserver === 'undefined') return;

    const rect = el.getBoundingClientRect();
    // Elements already visible in or above the viewport stay visible immediately.
    if (rect.top < window.innerHeight) return;

    setState('hidden');
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setState('visible');
            obs.disconnect();
            break;
          }
        }
      },
      { threshold: 0.02, rootMargin: '0px 0px 0px 0px' }
    );
    obs.observe(el);

    return () => {
      obs.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      data-reveal={state}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal-item ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Scrubbed hero depth parallax driven by CSS custom property `--hero-scroll` (0 -> 1).
 * When the target is a tall sticky scroll-runway (`offsetHeight > innerHeight + 80`),
 * progress spans the exact pinned scroll distance and calls `onProgress(progress, isPinned)`.
 * Uses passive scroll + rAF with zero layout reads during scroll frames.
 */
export function useHeroScrollParallax(
  sectionRef: React.RefObject<HTMLElement | null>,
  onProgress?: (progress: number, isPinned: boolean) => void,
) {
  const onProgressRef = useRef(onProgress);
  onProgressRef.current = onProgress;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let isPinned = false;
    let maxScroll = 1;
    let trackTop = 0;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      trackTop = rect.top + window.scrollY;
      const pinnedDistance = el.offsetHeight - window.innerHeight;
      const innerHero = el.querySelector<HTMLElement>('.landing-home-hero');
      const isSticky = innerHero ? window.getComputedStyle(innerHero).position === 'sticky' : false;
      isPinned = isSticky && pinnedDistance > 80;
      maxScroll = isPinned ? pinnedDistance : Math.max(480, el.offsetHeight * 0.85);
    };

    const update = () => {
      raf = 0;
      const scrolled = Math.max(0, window.scrollY - trackTop);
      const progress = Math.min(1, Math.max(0, scrolled / maxScroll));
      el.style.setProperty('--hero-scroll', progress.toFixed(4));
      onProgressRef.current?.(progress, isPinned);
    };

    const onResize = () => {
      measure();
      update();
    };

    measure();
    update();
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [sectionRef]);
}
