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
    if (rect.top <= window.innerHeight * 0.94) return;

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
      { threshold: 0.08, rootMargin: '0px 0px -36px 0px' }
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
 * Uses passive scroll + rAF with zero layout reads during scroll frames.
 */
export function useHeroScrollParallax(sectionRef: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let maxScroll = Math.max(480, el.offsetHeight * 0.85);
    const update = () => {
      raf = 0;
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.setProperty('--hero-scroll', progress.toFixed(4));
    };
    const onResize = () => {
      maxScroll = Math.max(480, el.offsetHeight * 0.85);
      update();
    };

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
