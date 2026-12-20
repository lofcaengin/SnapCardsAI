"use client";
import { AnimatePresence, m } from "motion/react";
import { useId } from "react";
import { chartCssVars, useChart } from "./chart-context";
function useSegmentVisibility() {
  const { selection, innerHeight } = useChart();
  const isVisible = selection?.active === true && Math.abs(selection.endX - selection.startX) > 5;
  return { selection, innerHeight, isVisible };
}
function SegmentBackground({
  fill = chartCssVars.segmentBackground
}) {
  const { selection, innerHeight, isVisible } = useSegmentVisibility();
  return <AnimatePresence>
      {isVisible && selection && <m.rect
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    fill={fill}
    height={innerHeight}
    initial={{ opacity: 0 }}
    transition={{ duration: 0.15 }}
    width={selection.endX - selection.startX}
    x={selection.startX}
    y={0}
  />}
    </AnimatePresence>;
}
SegmentBackground.displayName = "SegmentBackground";
function SegmentLine({
  x,
  stroke = chartCssVars.segmentLine,
  strokeWidth = 1,
  variant = "dashed",
  visible,
  innerHeight
}) {
  const gradientId = `segment-line-grad-${useId().replace(/:/g, "")}`;
  if (!visible) {
    return null;
  }
  if (variant === "gradient") {
    return <g>
        <defs>
          <linearGradient id={gradientId} x1="0%" x2="0%" y1="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: stroke, stopOpacity: 0 }} />
            <stop offset="10%" style={{ stopColor: stroke, stopOpacity: 1 }} />
            <stop offset="90%" style={{ stopColor: stroke, stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: stroke, stopOpacity: 0 }} />
          </linearGradient>
        </defs>
        <line
      stroke={`url(#${gradientId})`}
      strokeWidth={strokeWidth}
      x1={x}
      x2={x}
      y1={0}
      y2={innerHeight}
    />
      </g>;
  }
  return <line
    stroke={stroke}
    strokeDasharray={variant === "dashed" ? "4,4" : void 0}
    strokeWidth={strokeWidth}
    x1={x}
    x2={x}
    y1={0}
    y2={innerHeight}
  />;
}
function SegmentLineFrom(props) {
  const { selection, innerHeight, isVisible } = useSegmentVisibility();
  return <SegmentLine
    {...props}
    innerHeight={innerHeight}
    visible={isVisible}
    x={selection?.startX ?? 0}
  />;
}
SegmentLineFrom.displayName = "SegmentLineFrom";
function SegmentLineTo(props) {
  const { selection, innerHeight, isVisible } = useSegmentVisibility();
  return <SegmentLine
    {...props}
    innerHeight={innerHeight}
    visible={isVisible}
    x={selection?.endX ?? 0}
  />;
}
SegmentLineTo.displayName = "SegmentLineTo";
export {
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo
};
