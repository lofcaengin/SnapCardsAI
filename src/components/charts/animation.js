const DEFAULT_ANIMATION_EASING = "cubic-bezier(0.85, 0, 0.15, 1)";
const DEFAULT_ANIMATION_DURATION_MS = 1100;
const DEFAULT_CHART_ENTER_TRANSITION = {
  type: "tween",
  duration: DEFAULT_ANIMATION_DURATION_MS / 1e3,
  ease: [0.85, 0, 0.15, 1]
};
function clipRevealTransition(enterTransition) {
  if (enterTransition?.type === "tween") {
    return {
      ...enterTransition,
      ease: enterTransition.ease ?? DEFAULT_CHART_ENTER_TRANSITION.ease
    };
  }
  const duration = typeof enterTransition?.duration === "number" ? enterTransition.duration : DEFAULT_ANIMATION_DURATION_MS / 1e3;
  return {
    type: "tween",
    duration,
    ease: DEFAULT_CHART_ENTER_TRANSITION.ease
  };
}
const GRID_RING_STAGGER_S = 0.08;
const GRID_RING_SPRING = {
  type: "spring",
  stiffness: 100,
  damping: 15,
  mass: 1
};
const GRID_SPOKE_STAGGER_S = 0.05;
const GRID_SPOKE_SPRING = {
  type: "spring",
  stiffness: 80,
  damping: 15,
  mass: 1
};
const GRID_VALUE_LABEL_STAGGER_S = 0.06;
const GRID_ANGLE_LABEL_STAGGER_S = 0.08;
const GRID_ANGLE_LABEL_FADE_S = 0.5;
function gridLabelDelay(ringCount, ringStagger = GRID_RING_STAGGER_S) {
  return ringCount * ringStagger * 0.5;
}
export {
  DEFAULT_ANIMATION_DURATION_MS,
  DEFAULT_ANIMATION_EASING,
  DEFAULT_CHART_ENTER_TRANSITION,
  GRID_ANGLE_LABEL_FADE_S,
  GRID_ANGLE_LABEL_STAGGER_S,
  GRID_RING_SPRING,
  GRID_RING_STAGGER_S,
  GRID_SPOKE_SPRING,
  GRID_SPOKE_STAGGER_S,
  GRID_VALUE_LABEL_STAGGER_S,
  clipRevealTransition,
  gridLabelDelay
};
