"use client";
import { MotionGlobalConfig } from "motion/react";
import { memo, useLayoutEffect, useRef } from "react";
import { DEFAULT_ANIMATION_EASING } from "./animation";
function MarkerCircles({
  fill,
  stroke,
  strokeWidth,
  ringGap,
  outlineWidth,
  outlineColor,
  radius
}) {
  const resolvedStroke = stroke ?? fill ?? "currentColor";
  const resolvedOutlineColor = outlineColor ?? resolvedStroke;
  const ringOuter = strokeWidth > 0 ? radius + ringGap + strokeWidth : radius;
  const outlineRadius = outlineWidth > 0 ? ringOuter + outlineWidth / 2 : 0;
  return <>
      {outlineWidth > 0 ? <circle
    cx={0}
    cy={0}
    fill="none"
    r={outlineRadius}
    stroke={resolvedOutlineColor}
    strokeWidth={outlineWidth}
  /> : null}
      <circle cx={0} cy={0} fill={fill} r={radius} />
      {strokeWidth > 0 ? <circle
    cx={0}
    cy={0}
    fill="none"
    r={radius + ringGap + strokeWidth / 2}
    stroke={resolvedStroke}
    strokeWidth={strokeWidth}
  /> : null}
    </>;
}
const StaticSeriesPointMarker = memo(function StaticSeriesPointMarker2({
  cx,
  cy,
  scale = 1,
  fill,
  stroke,
  strokeWidth = 2,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  radius = 5
}) {
  if (strokeWidth <= 0 && outlineWidth <= 0) {
    return <circle cx={cx} cy={cy} fill={fill} r={radius * scale} />;
  }
  return <g transform={`translate(${cx}, ${cy}) scale(${scale})`}>
      <MarkerCircles
    fill={fill}
    outlineColor={outlineColor}
    outlineWidth={outlineWidth}
    radius={radius}
    ringGap={ringGap}
    stroke={stroke}
    strokeWidth={strokeWidth}
  />
    </g>;
});
const MARKER_ENTERED_STYLE = { opacity: 1, filter: "blur(0px)" };
function SeriesPointMarker({
  dataKey,
  index,
  cx,
  cy,
  enterBlur = 2,
  revealDelay,
  revealEpoch,
  enterDuration,
  enterEasing = DEFAULT_ANIMATION_EASING,
  enterOffsetY = 0,
  fill,
  stroke,
  strokeWidth = 2,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  radius = 5
}) {
  const enterRef = useRef(null);
  const timingRef = useRef({
    enterBlur,
    revealDelay,
    enterDuration,
    enterEasing,
    enterOffsetY
  });
  timingRef.current = {
    enterBlur,
    revealDelay,
    enterDuration,
    enterEasing,
    enterOffsetY
  };
  useLayoutEffect(() => {
    const element = enterRef.current;
    if (!element || typeof element.animate !== "function" || MotionGlobalConfig.skipAnimations || MotionGlobalConfig.instantAnimations) {
      return;
    }
    const timing = timingRef.current;
    const from = {
      opacity: 0,
      filter: `blur(${timing.enterBlur}px)`
    };
    const to = { ...MARKER_ENTERED_STYLE };
    if (timing.enterOffsetY !== 0) {
      from.transform = `translate(0px, ${timing.enterOffsetY}px)`;
      to.transform = "translate(0px, 0px)";
    }
    const animation = element.animate([from, to], {
      delay: timing.revealDelay * 1e3,
      duration: timing.enterDuration * 1e3,
      easing: timing.enterEasing,
      fill: "backwards"
    });
    return () => animation.cancel();
  }, [revealEpoch]);
  return <g transform={`translate(${cx}, ${cy})`}>
      <g
    key={`${dataKey}-${index}-${revealEpoch}`}
    ref={enterRef}
    style={MARKER_ENTERED_STYLE}
  >
        <MarkerCircles
    fill={fill}
    outlineColor={outlineColor}
    outlineWidth={outlineWidth}
    radius={radius}
    ringGap={ringGap}
    stroke={stroke}
    strokeWidth={strokeWidth}
  />
      </g>
    </g>;
}
function getSeriesMarkerVisualExtent(style) {
  const radius = style.radius ?? 5;
  const strokeWidth = style.strokeWidth ?? 2;
  const ringGap = style.ringGap ?? 2;
  const outlineWidth = style.outlineWidth ?? 0;
  const showActiveHighlight = style.showActiveHighlight ?? true;
  const ring = strokeWidth > 0 ? ringGap + strokeWidth : 0;
  const outline = outlineWidth > 0 ? outlineWidth : 0;
  const highlightPad = showActiveHighlight ? radius * 0.35 : 0;
  return radius + ring + outline + highlightPad + 2;
}
export {
  SeriesPointMarker,
  StaticSeriesPointMarker,
  getSeriesMarkerVisualExtent
};
