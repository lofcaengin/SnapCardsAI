"use client";
import {
  useSpring,
  useTransform,
  useVelocity
} from "motion/react";
import { useLayoutEffect, useRef } from "react";
const DEFAULTS = {
  scale: 0.06,
  stretch: 0.08,
  maxVelocity: 1600
};
const SWELL_SPRING = { stiffness: 420, damping: 32, mass: 0.6 };
function resolveDatePillVelocity(value) {
  if (!value) {
    return null;
  }
  return value === true ? DEFAULTS : { ...DEFAULTS, ...value };
}
function velocitySwell(velocity, maxVelocity) {
  if (maxVelocity <= 0) {
    return 0;
  }
  const t = Math.min(Math.abs(velocity) / maxVelocity, 1);
  return t * (2 - t);
}
function useVelocityStretch(x, config) {
  const configRef = useRef(config);
  useLayoutEffect(() => {
    configRef.current = config;
  });
  const velocity = useVelocity(x);
  const swell = useTransform(velocity, (v) => {
    const c = configRef.current;
    return c ? velocitySwell(v, c.maxVelocity) : 0;
  });
  const smooth = useSpring(swell, SWELL_SPRING);
  const scaleX = useTransform(smooth, (a) => {
    const c = configRef.current;
    return c ? 1 + a * (c.scale + c.stretch) : 1;
  });
  const scaleY = useTransform(smooth, (a) => {
    const c = configRef.current;
    return c ? 1 + a * c.scale : 1;
  });
  return { scaleX, scaleY };
}
export {
  resolveDatePillVelocity,
  useVelocityStretch,
  velocitySwell
};
