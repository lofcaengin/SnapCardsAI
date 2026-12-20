import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

// Route motion from the transitions-ds "Page side-by-side" recipe; the CSS is
// in src/styles/page-transitions.css. Depth sets the direction: a deeper
// route slides in from the right, a shallower one from the left.
const depth = (path) => (path === '/' ? 0 : path.startsWith('/dashboard') ? 1 : 2);
const direction = (from, to) => (depth(to) < depth(from) ? 'back' : 'forward');

// Set while a View Transition is waiting for the new route to render.
let resolvePending = null;
let viewTransitionRunning = false;

// Drop-in for useNavigate that wraps the route change in a View Transition.
export function useTransitionNavigate() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return useCallback(
    (to, options) => {
      const target = typeof to === 'string' ? to.split(/[?#]/)[0] : null;
      // A second tap while a page change is running is ignored.
      if (viewTransitionRunning) return;
      if (typeof to !== 'string' || !document.startViewTransition || target === pathname) {
        navigate(to, options);
        return;
      }
      const root = document.documentElement;
      root.dataset.navDir = direction(pathname, target);
      viewTransitionRunning = true;
      const transition = document.startViewTransition(
        () =>
          new Promise((resolve) => {
            resolvePending = resolve;
            navigate(to, options);
            // React Router renders the new route in a transition, so wait for
            // RouteTransition to report the commit, with a cap.
            setTimeout(resolve, 300);
          })
      );
      transition.finished.finally(() => {
        viewTransitionRunning = false;
        delete root.dataset.navDir;
      });
    },
    [navigate, pathname]
  );
}

// Wraps the routes. Reports each commit to a waiting View Transition, and
// plays the enter on its own when no View Transition ran.
export function RouteTransition({ children }) {
  const { pathname } = useLocation();
  const previous = useRef(null);
  const enter = previous.current && previous.current !== pathname && !viewTransitionRunning
    ? direction(previous.current, pathname)
    : undefined;

  useLayoutEffect(() => {
    previous.current = pathname;
    if (resolvePending) {
      resolvePending();
      resolvePending = null;
    }
  }, [pathname]);

  return (
    <div key={pathname} className="t-route" data-enter={enter}>
      {children}
    </div>
  );
}
