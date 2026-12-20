"use client";
import { m, useReducedMotion } from "motion/react";
import { useMemo } from "react";
import {
  chartCssVars,
  useChartHoverSelector,
  useChartStable,
  useSettledYScale
} from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";
const HOVER_TRANSITION = "opacity 0.15s ease-in-out";
function useBarSlots(barKey, groupGap, yAxisId) {
  const {
    data,
    lines,
    stacked,
    orientation,
    barScale,
    bandWidth = 0,
    barXAccessor,
    animationDuration
  } = useChartStable();
  const lineIndex = barKey ? lines.findIndex((line) => line.dataKey === barKey) : 0;
  const seriesIndex = Math.max(lineIndex, 0);
  const valueScale = useSettledYScale(yAxisId ?? lines[seriesIndex]?.yAxisId);
  const seriesCount = Math.max(lines.length, 1);
  const slots = useMemo(() => {
    if (!(barScale && barXAccessor) || stacked) {
      return null;
    }
    const gap = seriesCount > 1 ? groupGap : 0;
    const width = (bandWidth - gap * (seriesCount - 1)) / seriesCount;
    return data.map((datum, index) => ({
      index,
      center: (barScale(barXAccessor(datum)) ?? 0) + seriesIndex * (width + gap) + width / 2,
      width,
      datum
    }));
  }, [
    data,
    barScale,
    barXAccessor,
    bandWidth,
    stacked,
    groupGap,
    seriesCount,
    seriesIndex
  ]);
  if (!slots) {
    return null;
  }
  const spread = (animationDuration || 1100) * 0.4;
  return {
    slots,
    isHorizontal: orientation === "horizontal",
    valueScale,
    seriesIndex,
    staggerSeconds: data.length > 1 ? spread / 1e3 / data.length : 0
  };
}
function finite(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function useRowFade(seriesIndex) {
  const hoveredBarIndex = useChartHoverSelector(
    (hover) => hover.hoveredBarIndex ?? null
  );
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const legendDimmed = legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  return (index) => legendDimmed || hoveredBarIndex !== null && hoveredBarIndex !== index;
}
function segment(isHorizontal, center, from, to) {
  return isHorizontal ? { x1: from, x2: to, y1: center, y2: center } : { x1: center, x2: center, y1: from, y2: to };
}
function crossbar(isHorizontal, center, halfWidth, at) {
  return isHorizontal ? { x1: at, x2: at, y1: center - halfWidth, y2: center + halfWidth } : { x1: center - halfWidth, x2: center + halfWidth, y1: at, y2: at };
}
function WhiskerLine({
  animate,
  center,
  enterKey,
  isHorizontal,
  transition,
  lowPos,
  highPos,
  halfCap,
  strokeDasharray
}) {
  const mid = (lowPos + highPos) / 2;
  return <>
      <m.line
    animate={segment(isHorizontal, center, lowPos, highPos)}
    initial={animate ? segment(isHorizontal, center, mid, mid) : false}
    key={`line-${enterKey}`}
    strokeDasharray={strokeDasharray || void 0}
    transition={transition}
  />
      {halfCap > 0 ? [lowPos, highPos].map((at, end) => {
    const cap = crossbar(isHorizontal, center, halfCap, at);
    return <m.line
      animate={{ opacity: 1, ...cap }}
      initial={animate ? { opacity: 0, ...cap } : false}
      key={`cap-${end}-${enterKey}`}
      transition={transition}
    />;
  }) : null}
    </>;
}
function OutlierDots({
  animate,
  center,
  enterKey,
  isHorizontal,
  transition,
  values,
  valueScale,
  radius,
  strokeWidth,
  fill
}) {
  return values.map((value, i) => {
    const v = finite(value);
    if (v === void 0) {
      return null;
    }
    const at = valueScale(v) ?? 0;
    return <m.circle
      animate={{ opacity: 1 }}
      cx={isHorizontal ? at : center}
      cy={isHorizontal ? center : at}
      fill={fill}
      initial={animate ? { opacity: 0 } : false}
      key={`outlier-${i}-${enterKey}`}
      r={radius}
      strokeWidth={Math.min(strokeWidth, radius)}
      transition={transition}
    />;
  });
}
function BarWhisker({
  lowKey,
  highKey,
  barKey,
  outliersKey,
  yAxisId,
  stroke = chartCssVars.foreground,
  colorKey,
  strokeWidth = 1.5,
  capWidth = 0.5,
  strokeDasharray,
  outlierRadius = 3,
  outlierFill = chartCssVars.background,
  fadedOpacity = 0.3,
  groupGap = 4,
  animate = true
}) {
  const {
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    yDomainTweenDuration
  } = useChartStable();
  const reducedMotion = useReducedMotion();
  const layout = useBarSlots(barKey, groupGap, yAxisId);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  if (!layout) {
    return null;
  }
  const { slots, isHorizontal, valueScale, staggerSeconds } = layout;
  const morphTransition = isLoaded ? dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion) : null;
  return <g data-bar-whisker={`${lowKey}-${highKey}`} pointerEvents="none">
      {slots.map(({ index, center, width, datum }) => {
    const low = finite(datum[lowKey]);
    const high = finite(datum[highKey]);
    const outliers = outliersKey ? datum[outliersKey] : void 0;
    const hasRange = low !== void 0 && high !== void 0;
    const hasOutliers = Array.isArray(outliers) && outliers.length > 0;
    if (!(hasRange || hasOutliers)) {
      return null;
    }
    const rowColor = colorKey ? datum[colorKey] : void 0;
    const color = typeof rowColor === "string" ? rowColor : stroke;
    const transition = morphTransition ?? transitionWithDelay(enterTransition, index * staggerSeconds);
    const enterKey = `${index}-${revealEpoch}`;
    return <g
      color={color}
      key={index}
      opacity={isFaded(index) ? fadedOpacity : 1}
      stroke={color}
      strokeLinecap="round"
      strokeWidth={strokeWidth}
      style={{ transition: HOVER_TRANSITION }}
    >
            {hasRange ? <WhiskerLine
      animate={animate}
      center={center}
      enterKey={enterKey}
      halfCap={width * capWidth / 2}
      highPos={valueScale(high) ?? 0}
      isHorizontal={isHorizontal}
      lowPos={valueScale(low) ?? 0}
      strokeDasharray={strokeDasharray}
      transition={transition}
    /> : null}
            {hasOutliers ? <OutlierDots
      animate={animate}
      center={center}
      enterKey={enterKey}
      fill={outlierFill}
      isHorizontal={isHorizontal}
      radius={outlierRadius}
      strokeWidth={strokeWidth}
      transition={transition}
      valueScale={valueScale}
      values={outliers}
    /> : null}
          </g>;
  })}
    </g>;
}
BarWhisker.displayName = "BarWhisker";
BarWhisker.__barDomainKeys = (props) => [props.lowKey, props.highKey, props.outliersKey].filter(
  (key) => Boolean(key)
);
BarWhisker.__barKey = (props) => props.barKey;
function BarTick({
  valueKey,
  barKey,
  yAxisId,
  stroke = chartCssVars.background,
  colorKey,
  strokeWidth = 2,
  strokeDasharray,
  width: widthFraction = 1,
  fadedOpacity = 0.3,
  groupGap = 4,
  animate = true
}) {
  const {
    enterTransition,
    revealEpoch = 0,
    isLoaded,
    yDomainTweenDuration
  } = useChartStable();
  const reducedMotion = useReducedMotion();
  const layout = useBarSlots(barKey, groupGap, yAxisId);
  const isFaded = useRowFade(layout?.seriesIndex ?? 0);
  if (!layout) {
    return null;
  }
  const { slots, isHorizontal, valueScale, staggerSeconds } = layout;
  const morphTransition = isLoaded ? dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion) : null;
  return <g data-bar-tick={valueKey} pointerEvents="none">
      {slots.map(({ index, center, width, datum }) => {
    const value = finite(datum[valueKey]);
    if (value === void 0) {
      return null;
    }
    const rowColor = colorKey ? datum[colorKey] : void 0;
    const at = valueScale(value) ?? 0;
    const line = crossbar(
      isHorizontal,
      center,
      width * widthFraction / 2,
      at
    );
    return <g
      key={index}
      opacity={isFaded(index) ? fadedOpacity : 1}
      style={{ transition: HOVER_TRANSITION }}
    >
            {
      /* Position is a Motion target too, so after the reveal the
         tick morphs to new data with the bars. */
    }
            <m.line
      animate={{ opacity: 1, ...line }}
      initial={animate ? { opacity: 0, ...line } : false}
      key={`tick-${revealEpoch}`}
      stroke={typeof rowColor === "string" ? rowColor : stroke}
      strokeDasharray={strokeDasharray || void 0}
      strokeLinecap="butt"
      strokeWidth={strokeWidth}
      transition={morphTransition ?? transitionWithDelay(enterTransition, index * staggerSeconds)}
    />
          </g>;
  })}
    </g>;
}
BarTick.displayName = "BarTick";
BarTick.__barDomainKeys = (props) => [props.valueKey];
BarTick.__barKey = (props) => props.barKey;
var bar_whisker_default = BarWhisker;
export {
  BarTick,
  BarWhisker,
  bar_whisker_default as default
};
