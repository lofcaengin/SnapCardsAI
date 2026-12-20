"use client";
import { useReducedMotion } from "motion/react";
import { useCallback, useMemo } from "react";
import { clipRevealTransition } from "./animation";
import {
  defaultScatterColors,
  useChartHover,
  useChartHoverSelector,
  useChartStable,
  useSettledYScale,
  useYScale
} from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
import { DATA_MORPH_CSS_EASE } from "./motion-utils";
import {
  getSeriesMarkerVisualExtent,
  SeriesPointMarker,
  StaticSeriesPointMarker
} from "./series-point-marker";
const BLOOM_SPREAD_RATIO = 0.5;
const BLOOM_DURATION_RATIO = 0.31;
const BLOOM_ORDER_JITTER = 0.15;
const BLOOM_EASING = "cubic-bezier(0.25, 1, 0.5, 1)";
const BLOOM_OFFSET_Y = 4;
function pointHash(seriesIndex, index) {
  const v = Math.sin(seriesIndex * 78.233 + index * 37.719 + 4127) * 43758.5453;
  return v - Math.floor(v);
}
function bloomDelay(cx, cy, innerWidth, innerHeight, seriesIndex, index, spreadSec) {
  const halfW = innerWidth / 2;
  const halfH = innerHeight / 2;
  const maxDist = Math.max(1, Math.hypot(halfW, halfH));
  const dist = Math.min(1, Math.hypot(cx - halfW, cy - halfH) / maxDist);
  const order = (1 - BLOOM_ORDER_JITTER) * dist + BLOOM_ORDER_JITTER * pointHash(seriesIndex, index);
  return (1 - (1 - order) * (1 - order)) * spreadSec;
}
function SeriesMarkers({
  dataKey,
  fill,
  stroke,
  strokeWidth = 2,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  radius = 5,
  animate = true,
  fadeOnHover = true,
  inactiveOpacity = 0.5,
  inactiveBlur = 2,
  enterBlur = 2,
  showActiveHighlight = true,
  getPointOffset,
  morphOnDataChange = false,
  entrance = "sweep"
}) {
  const {
    data,
    xScale,
    innerWidth,
    enterTransition,
    animationDuration,
    revealEpoch,
    isLoaded,
    xAccessor,
    lines,
    yDomainTweenDuration,
    innerHeight
  } = useChartStable();
  const reducedMotion = useReducedMotion();
  const seriesIndex = useMemo(() => {
    const index = lines.findIndex((line) => line.dataKey === dataKey);
    return index >= 0 ? index : 0;
  }, [lines, dataKey]);
  const seriesConfig = lines[seriesIndex];
  const liveYScale = useYScale(seriesConfig?.yAxisId);
  const settledYScale = useSettledYScale(seriesConfig?.yAxisId);
  const yScale = morphOnDataChange ? settledYScale : liveYScale;
  const seriesColor = defaultScatterColors[seriesIndex % defaultScatterColors.length] ?? defaultScatterColors[0];
  const resolvedFill = fill ?? seriesConfig?.stroke ?? seriesColor;
  const resolvedStroke = stroke ?? resolvedFill;
  const visualExtent = useMemo(
    () => getSeriesMarkerVisualExtent({
      radius,
      strokeWidth,
      ringGap,
      outlineWidth,
      showActiveHighlight
    }),
    [radius, strokeWidth, ringGap, outlineWidth, showActiveHighlight]
  );
  const revealDurationSec = clipRevealTransition(enterTransition).duration ?? animationDuration / 1e3;
  const isBloom = entrance === "bloom";
  const bloomSpreadSec = animationDuration / 1e3 * BLOOM_SPREAD_RATIO;
  const enterDuration = isBloom ? animationDuration / 1e3 * BLOOM_DURATION_RATIO : 0.5;
  const isRevealing = animate && !isLoaded;
  const plotKey = seriesConfig?.plotKey ?? dataKey;
  const getY = useCallback(
    (d) => {
      const value = d[plotKey];
      return typeof d[dataKey] === "number" && typeof value === "number" ? yScale(value) ?? 0 : null;
    },
    [dataKey, plotKey, yScale]
  );
  const points = useMemo(
    () => data.flatMap((d, index) => {
      const cy = getY(d);
      if (cy === null) {
        return [];
      }
      const offset = getPointOffset?.(index, seriesIndex);
      const cx = (xScale(xAccessor(d)) ?? 0) + (offset?.x ?? 0);
      const pointY = cy + (offset?.y ?? 0);
      let revealDelay = 0;
      if (innerWidth > 0 && isRevealing) {
        revealDelay = isBloom ? bloomDelay(
          cx,
          pointY,
          innerWidth,
          innerHeight,
          seriesIndex,
          index,
          bloomSpreadSec
        ) : Math.max(0, cx - visualExtent) / innerWidth * revealDurationSec;
      }
      return [{ index, cx, cy: pointY, revealDelay }];
    }),
    [
      data,
      getY,
      xScale,
      xAccessor,
      innerWidth,
      innerHeight,
      isRevealing,
      isBloom,
      bloomSpreadSec,
      revealDurationSec,
      visualExtent,
      getPointOffset,
      seriesIndex
    ]
  );
  const markerStyle = useMemo(
    () => ({
      fill: resolvedFill,
      stroke: resolvedStroke,
      strokeWidth,
      ringGap,
      outlineWidth,
      outlineColor,
      radius
    }),
    [
      resolvedFill,
      resolvedStroke,
      strokeWidth,
      ringGap,
      outlineWidth,
      outlineColor,
      radius
    ]
  );
  if (isRevealing) {
    return <g>
        {points.map((point) => <SeriesPointMarker
      cx={point.cx}
      cy={point.cy}
      dataKey={dataKey}
      enterBlur={enterBlur}
      enterDuration={enterDuration}
      enterEasing={isBloom ? BLOOM_EASING : void 0}
      enterOffsetY={isBloom ? BLOOM_OFFSET_Y : 0}
      index={point.index}
      key={`${dataKey}-${point.index}`}
      revealDelay={point.revealDelay}
      revealEpoch={revealEpoch ?? 0}
      {...markerStyle}
    />)}
      </g>;
  }
  const plainDots = strokeWidth <= 0 && outlineWidth <= 0;
  const glide = morphOnDataChange && animate && !reducedMotion && yDomainTweenDuration > 0 ? {
    transition: `transform ${yDomainTweenDuration}ms ${DATA_MORPH_CSS_EASE}`
  } : null;
  const baseMarkers = points.map((point) => {
    const key = `${dataKey}-${point.index}`;
    if (glide) {
      return <g
        key={key}
        style={{
          ...glide,
          transform: `translate(${point.cx}px, ${point.cy}px)`
        }}
      >
          {plainDots ? <circle fill={resolvedFill} r={radius} /> : <StaticSeriesPointMarker cx={0} cy={0} {...markerStyle} />}
        </g>;
    }
    return plainDots ? <circle
      cx={point.cx}
      cy={point.cy}
      fill={resolvedFill}
      key={key}
      r={radius}
    /> : <StaticSeriesPointMarker
      cx={point.cx}
      cy={point.cy}
      key={key}
      {...markerStyle}
    />;
  });
  const activeScale = showActiveHighlight ? 1.35 : 1;
  return <g>
      <SeriesMarkersDimWrapper
    enabled={fadeOnHover}
    inactiveBlur={inactiveBlur}
    inactiveOpacity={inactiveOpacity}
    seriesIndex={seriesIndex}
  >
        {baseMarkers}
      </SeriesMarkersDimWrapper>
      <SeriesMarkersActiveHighlight
    activeScale={activeScale}
    dataKey={dataKey}
    enabled={fadeOnHover}
    markerStyle={markerStyle}
    points={points}
  />
    </g>;
}
SeriesMarkers.displayName = "SeriesMarkers";
const selectIsTooltipShown = (hover) => hover.tooltipData !== null;
function SeriesMarkersDimWrapper({
  enabled,
  inactiveOpacity,
  inactiveBlur,
  seriesIndex,
  children
}) {
  const isHovered = useChartHoverSelector(selectIsTooltipShown);
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const isLegendDimmed = legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  const dimBase = enabled && (isHovered || isLegendDimmed);
  return <g
    opacity={dimBase ? inactiveOpacity : 1}
    style={{
      transition: "opacity 0.15s ease-in-out, filter 0.15s ease-in-out",
      filter: dimBase && inactiveBlur > 0 ? `blur(${inactiveBlur}px)` : "none"
    }}
  >
      {children}
    </g>;
}
function SeriesMarkersActiveHighlight({
  dataKey,
  enabled,
  points,
  markerStyle,
  activeScale
}) {
  const { tooltipData } = useChartHover();
  if (!enabled || tooltipData === null) {
    return null;
  }
  if (tooltipData.activeDataKey !== void 0 && tooltipData.activeDataKey !== dataKey) {
    return null;
  }
  const activePoint = points.find((point) => point.index === tooltipData.index);
  if (!activePoint) {
    return null;
  }
  return <StaticSeriesPointMarker
    cx={activePoint.cx}
    cy={activePoint.cy}
    scale={activeScale}
    {...markerStyle}
  />;
}
var series_markers_default = SeriesMarkers;
export {
  SeriesMarkers,
  series_markers_default as default
};
