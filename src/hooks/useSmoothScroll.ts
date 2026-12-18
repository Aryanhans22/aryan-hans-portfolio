import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'framer-motion';

/**
 * Initializes Lenis momentum smooth scrolling across the public portfolio
 * and exposes a smooth scrollToId helper for navigation and floating dock pills.
 */
export function useSmoothScroll(enabled = true) {
  const lenisRef = useRef<Lenis | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!enabled || prefersReduced) {
      lenisRef.current = null;
      return;
    }

    // Native touch scrolling on mobile/tablets is already hardware-accelerated without RAF overhead
    if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
      lenisRef.current = null;
      return;
    }

    const lenis = new Lenis({
      duration: 0.85,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      if (!document.hidden) {
        lenis.raf(time);
      }
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [enabled, prefersReduced]);

  const scrollToTarget = useCallback(
    (hrefOrId: string) => {
      const id = hrefOrId.startsWith('#') ? hrefOrId.slice(1) : hrefOrId;
      const el = document.getElementById(id);
      if (!el) return;

      if (lenisRef.current && !prefersReduced) {
        lenisRef.current.scrollTo(el, {
          offset: -84,
          duration: 1.1,
        });
      } else {
        el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [prefersReduced],
  );

  return { scrollToTarget };
}
