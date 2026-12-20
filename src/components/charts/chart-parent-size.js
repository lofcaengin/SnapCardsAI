"use client";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const ZERO_SIZE = { width: 0, height: 0 };
function readElementSize(element) {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width);
  const height = Number.parseFloat(style.height);
  return {
    width: Number.isFinite(width) ? width : element.clientWidth,
    height: Number.isFinite(height) ? height : element.clientHeight
  };
}
const sameSize = (a, b) => a.width === b.width && a.height === b.height;
function leadingDebounce(fn, wait) {
  let timeout;
  let pending = null;
  const debounced = (arg) => {
    if (timeout === void 0) {
      fn(arg);
      pending = null;
    } else {
      pending = { arg };
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      timeout = void 0;
      if (pending !== null) {
        fn(pending.arg);
        pending = null;
      }
    }, wait);
  };
  debounced.cancel = () => {
    clearTimeout(timeout);
    timeout = void 0;
    pending = null;
  };
  return debounced;
}
function useElementSize(ref, debounceTime = 0, { timing = "layout" } = {}) {
  const [size, setSize] = useState(ZERO_SIZE);
  useEffect(() => {
    const element = ref.current;
    if (timing !== "observer" || !element || typeof ResizeObserver === "undefined") {
      return;
    }
    const resize = leadingDebounce((next) => {
      setSize((prev) => sameSize(prev, next) ? prev : next);
    }, debounceTime);
    let frame = 0;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        frame = requestAnimationFrame(() => resize({ width, height }));
      }
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.cancel();
    };
  }, [ref, debounceTime, timing]);
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (timing !== "layout" || !element) {
      return;
    }
    const apply = () => {
      const next = readElementSize(element);
      setSize((prev) => sameSize(prev, next) ? prev : next);
    };
    apply();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    let timeout = null;
    let trailing = false;
    const observer = new ResizeObserver(() => {
      if (debounceTime <= 0) {
        apply();
        return;
      }
      if (timeout !== null) {
        trailing = true;
        return;
      }
      apply();
      const flush = () => {
        if (trailing) {
          trailing = false;
          apply();
          timeout = setTimeout(flush, debounceTime);
          return;
        }
        timeout = null;
      };
      timeout = setTimeout(flush, debounceTime);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      if (timeout !== null) {
        clearTimeout(timeout);
      }
    };
  }, [ref, debounceTime, timing]);
  return size;
}
function ParentSize({
  children,
  className,
  debounceTime,
  style
}) {
  const parentRef = useRef(null);
  const { width, height } = useElementSize(parentRef, debounceTime ?? 300);
  return <div
    className={className}
    style={{ position: "relative", width: "100%", height: "100%", ...style }}
  >
      <div ref={parentRef} style={{ position: "absolute", inset: 0 }}>
        {children({ width, height })}
      </div>
    </div>;
}
export {
  ParentSize,
  useElementSize,
  useIsomorphicLayoutEffect
};
