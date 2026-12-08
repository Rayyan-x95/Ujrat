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
    const update = () => {
      raf = 0;
      const maxScroll = Math.max(480, el.offsetHeight * 0.85);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      el.style.setProperty('--hero-scroll', progress.toFixed(4));
    };

    update();
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [sectionRef]);
}

interface AnimatedNumberProps {
  value: number;
  formatter?: (n: number) => string;
  durationMs?: number;
}

/**
 * Smooth ease-out numeric counter for KPI metrics & savings calculator values.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter = (n) => String(Math.round(n)),
  durationMs = 560,
}) => {
  const spanRef = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState<number>(value);
  const prevValueRef = useRef<number>(value);
  const hasPlayedRef = useRef(false);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || typeof window === 'undefined') {
      setDisplay(value);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(value);
      prevValueRef.current = value;
      return;
    }

    const animateFromTo = (fromVal: number, toVal: number) => {
      const start = performance.now();
      let raf = 0;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(fromVal + (toVal - fromVal) * eased);
        if (t < 1) {
          raf = requestAnimationFrame(tick);
        } else {
          prevValueRef.current = toVal;
        }
      };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    };

    if (hasPlayedRef.current) {
      return animateFromTo(prevValueRef.current, value);
    }

    if (typeof IntersectionObserver === 'undefined') {
      hasPlayedRef.current = true;
      setDisplay(value);
      return;
    }

    let cleanupAnim: (() => void) | undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          hasPlayedRef.current = true;
          cleanupAnim = animateFromTo(0, value);
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);

    return () => {
      obs.disconnect();
      if (cleanupAnim) cleanupAnim();
    };
  }, [value, durationMs]);

  return <span ref={spanRef}>{formatter(display)}</span>;
};
