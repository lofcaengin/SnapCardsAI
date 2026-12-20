"use client";
import {
  animate,
  useMotionValue,
  useReducedMotion,
  useTransform
} from "motion/react";
import { useLayoutEffect, useRef, useState } from "react";
import { DATA_MORPH_DURATION_MS, DATA_MORPH_EASE } from "./motion-utils";
function lerpValues(from, to, progress) {
  return to.map((target, index) => {
    const start = from[index] ?? target;
    return start + (target - start) * progress;
  });
}
function useValueMorph(targets, {
  enabled,
  durationMs = DATA_MORPH_DURATION_MS
}) {
  const reducedMotion = useReducedMotion();
  const key = targets.join(",");
  const fromRef = useRef(targets);
  const toRef = useRef(targets);
  const shownRef = useRef(targets);
  const prevKeyRef = useRef(key);
  const progress = useMotionValue(1);
  const [morphing, setMorphing] = useState(false);
  const optionsRef = useRef({ active: false, durationMs });
  optionsRef.current = {
    active: enabled && !reducedMotion && durationMs > 0,
    durationMs
  };
  const values = useTransform(progress, (p) => {
    const next = lerpValues(fromRef.current, toRef.current, p);
    shownRef.current = next;
    return next;
  });
  useLayoutEffect(() => {
    if (prevKeyRef.current === key) {
      return;
    }
    prevKeyRef.current = key;
    const { active, durationMs: duration } = optionsRef.current;
    fromRef.current = active ? shownRef.current : targets;
    toRef.current = targets;
    if (!active) {
      shownRef.current = targets;
      progress.jump(1);
      setMorphing(false);
      return;
    }
    progress.jump(0);
    setMorphing(true);
    const control = animate(progress, 1, {
      duration: duration / 1e3,
      ease: [...DATA_MORPH_EASE],
      onComplete: () => setMorphing(false)
    });
    return () => control.stop();
  }, [key, progress]);
  return { values, morphing };
}
export {
  useValueMorph
};
