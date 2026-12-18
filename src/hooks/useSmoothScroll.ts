import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'framer-motion';

/**
 * Initializes Lenis momentum smooth scrolling across the public portfolio
 * and exposes a smooth scrollToId helper for navigation and floating dock pills.
 */
export function useSmoothScroll(enabled = true) {
  const lenisRef = useRef<Lenis | null>(null);
  const kickRafRef = useRef<() => void>(() => {});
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
      duration: 0.8,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;

    let rafId = 0;
    let activeUntil = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      if (performance.now() < activeUntil && !document.hidden) {
        rafId = window.requestAnimationFrame(raf);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      activeUntil = performance.now() + 1200;
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(raf);
      }
    };

    kickRafRef.current = kick;
    window.addEventListener('wheel', kick, { passive: true });
    window.addEventListener('scroll', kick, { passive: true });

    return () => {
      window.removeEventListener('wheel', kick);
      window.removeEventListener('scroll', kick);
      if (rafId) window.cancelAnimationFrame(rafId);
      kickRafRef.current = () => {};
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
        kickRafRef.current();
        lenisRef.current.scrollTo(el, {
          offset: -84,
          duration: 0.85,
        });
      } else {
        el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      }
    },
    [prefersReduced],
  );

  return { scrollToTarget };
}
