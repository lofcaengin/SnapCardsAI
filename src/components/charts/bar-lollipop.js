"use client";
import { m } from "motion/react";
import { memo, useMemo } from "react";
import {
  chartCssVars,
  useChart,
  useChartStable,
  useYScale
} from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
import { transitionWithDelay } from "./motion-utils";
const HOVER_TRANSITION = "150ms ease-out";
const DIMMED_OPACITY = 0.2;
function useLollipopShapes({
  dataKey,
  colorKey,
  fill,
  groupGap,
  seriesIndex,
  seriesCount,
  valueScale
}) {
  const { data, barScale, bandWidth = 0, barXAccessor } = useChartStable();
  return useMemo(() => {
    if (!(barScale && barXAccessor)) {
      return [];
    }
    const effectiveGroupGap = seriesCount > 1 ? groupGap : 0;
    const slotWidth = seriesCount > 0 ? (bandWidth - effectiveGroupGap * (seriesCount - 1)) / seriesCount : bandWidth;
    const shapes = [];
    data.forEach((datum, index) => {
      const value = datum[dataKey];
      if (typeof value !== "number" || Number.isNaN(value)) {
        return;
      }
      const category = barXAccessor(datum);
      const bandPos = barScale(category) ?? 0;
      const rowColor = colorKey ? datum[colorKey] : void 0;
      shapes.push({
        key: `${dataKey}-${category}`,
        x: bandPos + seriesIndex * (slotWidth + effectiveGroupGap) + slotWidth / 2,
        valueY: valueScale(value) ?? 0,
        color: typeof rowColor === "string" ? rowColor : fill,
        index
      });
    });
    return shapes;
  }, [
    data,
    barScale,
    bandWidth,
    barXAccessor,
    dataKey,
    colorKey,
    fill,
    groupGap,
    seriesIndex,
    seriesCount,
    valueScale
  ]);
}
const LollipopStem = memo(function LollipopStem2({
  shape,
  baselineY,
  radius,
  activeRadiusOffset,
  showHalo,
  stemStroke,
  stemWidth,
  stemDasharray,
  stemOpacity,
  stemGap,
  isActive,
  isFaded,
  fadedOpacity,
  animate,
  delaySeconds
}) {
  const { enterTransition, revealEpoch = 0 } = useChartStable();
  const length = shape.valueY - baselineY;
  const direction = Math.sign(length) || 1;
  const reach = radius + stemGap;
  const stemEnd = shape.valueY - direction * reach;
  const hasStem = Math.abs(length) > reach;
  const transition = transitionWithDelay(enterTransition, delaySeconds);
  const enterKey = `${shape.key}-${revealEpoch}`;
  return <g
    opacity={isFaded ? fadedOpacity : 1}
    style={{ transition: `opacity ${HOVER_TRANSITION}` }}
  >
      {hasStem ? <m.line
    animate={{ y2: stemEnd }}
    initial={animate ? { y2: baselineY } : false}
    key={`stem-${enterKey}`}
    stroke={stemStroke}
    strokeDasharray={stemDasharray || void 0}
    strokeOpacity={isActive ? 0.9 : stemOpacity}
    strokeWidth={stemWidth}
    style={{ transition: `stroke-opacity ${HOVER_TRANSITION}` }}
    transition={transition}
    x1={shape.x}
    x2={shape.x}
    y1={baselineY}
  /> : null}
      <m.g
    animate={{ y: shape.valueY }}
    initial={animate ? { y: baselineY } : false}
    key={`dot-${enterKey}`}
    transition={transition}
  >
        {showHalo ? <circle
    cx={shape.x}
    cy={0}
    fill={shape.color}
    opacity={isActive ? 0.25 : 0}
    r={radius * 2}
    style={{ transition: `opacity ${HOVER_TRANSITION}` }}
  /> : null}
        <circle
    cx={shape.x}
    cy={0}
    fill={shape.color}
    r={isActive ? radius + activeRadiusOffset : radius}
    stroke={isActive ? chartCssVars.background : "none"}
    strokeWidth={2}
    style={{ transition: `r ${HOVER_TRANSITION}` }}
  />
      </m.g>
    </g>;
});
function LollipopHighlight({
  x,
  width,
  opacity
}) {
  const { innerHeight, margin } = useChartStable();
  const overshoot = margin.top / 4;
  return <rect
    fill={chartCssVars.foreground}
    height={innerHeight + overshoot * 2}
    opacity={x === null ? 0 : opacity}
    rx={width / 2}
    style={{
      transition: `opacity ${HOVER_TRANSITION}, x ${HOVER_TRANSITION}`
    }}
    width={width}
    x={(x ?? 0) - width / 2}
    y={-overshoot}
  />;
}
function BarLollipop({
  dataKey,
  yAxisId,
  fill = chartCssVars.linePrimary,
  colorKey,
  radius = 6,
  activeRadiusOffset = 1.5,
  showHalo = true,
  stemStroke = chartCssVars.foregroundMuted,
  stemWidth = 1.5,
  stemDasharray = "4,4",
  stemOpacity = 0.45,
  stemGap = 3,
  showBaseline = true,
  showHighlight = true,
  highlightWidth,
  highlightOpacity = 0.06,
  fadedOpacity = 1,
  dimRow,
  animate = true,
  staggerDelay,
  groupGap = 4
}) {
  const {
    lines,
    orientation,
    stacked,
    innerWidth,
    innerHeight,
    animationDuration,
    data,
    hoveredBarIndex = null
  } = useChart();
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const lineIndex = lines.findIndex((line) => line.dataKey === dataKey);
  const seriesIndex = Math.max(lineIndex, 0);
  const valueScale = useYScale(yAxisId ?? lines[seriesIndex]?.yAxisId);
  const shapes = useLollipopShapes({
    dataKey,
    colorKey,
    fill,
    groupGap,
    seriesIndex,
    seriesCount: lines.length,
    valueScale
  });
  if (orientation === "horizontal" || stacked) {
    return null;
  }
  const baselineY = valueScale(0) ?? innerHeight;
  const isLegendDimmed = legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  const staggerSeconds = staggerDelay ?? (data.length > 1 ? (animationDuration || 1100) * 0.4 / 1e3 / data.length : 0);
  const isLeadSeries = seriesIndex === 0;
  const activeShape = hoveredBarIndex === null ? void 0 : shapes.find((shape) => shape.index === hoveredBarIndex);
  return <g data-bar-lollipop={dataKey} style={{ pointerEvents: "none" }}>
      {showHighlight && isLeadSeries ? <LollipopHighlight
    opacity={highlightOpacity}
    width={highlightWidth ?? radius * 4}
    x={activeShape?.x ?? null}
  /> : null}
      {showBaseline && isLeadSeries ? <line
    stroke={chartCssVars.foregroundMuted}
    strokeOpacity={0.6}
    x1={0}
    x2={innerWidth}
    y1={baselineY}
    y2={baselineY}
  /> : null}
      {shapes.map((shape) => {
    const datum = data[shape.index];
    const isRowDimmed = isLegendDimmed || dimRow !== void 0 && datum !== void 0 && dimRow(datum, shape.index);
    return <LollipopStem
      activeRadiusOffset={activeRadiusOffset}
      animate={animate}
      baselineY={baselineY}
      delaySeconds={shape.index * staggerSeconds}
      fadedOpacity={isRowDimmed ? DIMMED_OPACITY : fadedOpacity}
      isActive={shape.index === hoveredBarIndex}
      isFaded={isRowDimmed || hoveredBarIndex !== null && shape.index !== hoveredBarIndex}
      key={shape.key}
      radius={radius}
      shape={shape}
      showHalo={showHalo}
      stemDasharray={stemDasharray}
      stemGap={stemGap}
      stemOpacity={stemOpacity}
      stemStroke={stemStroke}
      stemWidth={stemWidth}
    />;
  })}
    </g>;
}
BarLollipop.displayName = "BarLollipop";
var bar_lollipop_default = BarLollipop;
export {
  BarLollipop,
  bar_lollipop_default as default
};
