import React, { useEffect, useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

interface RouterScrollState {
  preserveScroll?: boolean;
}

export function scrollPageToTopInstant(): void {
  const html = document.documentElement;
  const previousBehavior = html.style.scrollBehavior;

  // Temporarily bypass global smooth-scroll so new routes open immediately at y=0
  html.style.scrollBehavior = 'auto';
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  html.scrollTop = 0;
  document.body.scrollTop = 0;

  requestAnimationFrame(() => {
    html.style.scrollBehavior = previousBehavior;
  });
}

export const ScrollToTop: React.FC = () => {
  const { pathname, search, hash, key, state } = useLocation();

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
  }, []);

  useLayoutEffect(() => {
    const routerState = (state as RouterScrollState | null) || null;
    if (routerState?.preserveScroll) {
      return;
    }

    if (hash) {
      const targetId = decodeURIComponent(hash.slice(1));
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    scrollPageToTopInstant();

    // Secondary frame check guarantees top alignment after initial paint / iframe layout
    const rafId = requestAnimationFrame(() => {
      if (window.scrollY > 0 || document.documentElement.scrollTop > 0) {
        scrollPageToTopInstant();
      }
    });

    return () => cancelAnimationFrame(rafId);
  }, [pathname, search, hash, key, state]);

  return null;
};
