"use client";
import { curveLinear, curveMonotoneX } from "d3-shape";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { AreaGradientDefs } from "./area-gradient-defs";
import {
  chartCssVars,
  useChartStable,
  useSettledYScale,
  useYScale
} from "./chart-context";
import {
  areaDitherPath,
  resolveDither
} from "./dither/dither-core";
import { resolveFadeSides } from "./fade-edges";
import {
  LineLoadingPulseStroke,
  resolveLineLoadingPulseMode
} from "./line-loading-pulse";
import { LINE_LOADING_LOOP_PAUSE_MS } from "./line-loading-timing";
import { areaClosedD, LinePath } from "./line-path";
import { LineLoadingSweep } from "./loading-sweep";
import {
  resolveDashTailBounds,
  usePathStrokeMetrics
} from "./path-stroke-utils";
import { SeriesDashTailOverlay } from "./series-dash-tail-overlay";
import { SeriesHighlightLayer } from "./series-highlight-layer";
import { SeriesHoverDim } from "./series-hover-dim";
import { SeriesMarkers } from "./series-markers";
import { seriesPathFromPoints } from "./series-path-utils";
import {
  useAnimatedSeriesPath
} from "./use-animated-series-path";
const NO_ROWS = [];
function morphAreaD(top, base, floor, curve) {
  const topPoints = top.points.filter((point) => !point.gap);
  if (topPoints.length === 0) {
    return "";
  }
  const topD = seriesPathFromPoints(
    topPoints,
    top.polyline ? curveLinear : curve
  );
  const basePoints = base?.points.filter((point) => !point.gap) ?? [];
  if (basePoints.length === 0) {
    const first = topPoints[0]?.x ?? 0;
    const last = topPoints.at(-1)?.x ?? 0;
    return `${topD}L${last},${floor}L${first},${floor}Z`;
  }
  const baseD = seriesPathFromPoints(
    [...basePoints].reverse(),
    base?.polyline ? curveLinear : curve
  );
  return `${topD}L${baseD.slice(1)}Z`;
}
function useAreaLoadingPulseState(chartPhase, loading, loadingPulseMode, notifyLoadingPulseComplete) {
  const phasePulseMode = resolveLineLoadingPulseMode(chartPhase);
  const pulseMode = loading === false ? null : loadingPulseMode ?? (loading === true ? "loop" : phasePulseMode);
  const showLoadingPulse = pulseMode != null;
  const showSeriesContent = chartPhase === "revealing" || chartPhase === "ready" || chartPhase === "exitingReady";
  const [pulseEpoch, setPulseEpoch] = useState(0);
  const handleLoadingPulseComplete = useCallback(() => {
    if (pulseMode === "loop") {
      window.setTimeout(() => {
        setPulseEpoch((epoch) => epoch + 1);
      }, LINE_LOADING_LOOP_PAUSE_MS);
      return;
    }
    notifyLoadingPulseComplete?.();
  }, [notifyLoadingPulseComplete, pulseMode]);
  return {
    handleLoadingPulseComplete,
    pulseMode,
    pulseEpoch,
    showLoadingPulse,
    showSeriesContent
  };
}
function Area({
  dataKey,
  yAxisId,
  fill = chartCssVars.linePrimary,
  fillOpacity = 0.4,
  stroke,
  strokeWidth = 2,
  curve = curveMonotoneX,
  animate = true,
  showLine = true,
  showHighlight = true,
  gradientToOpacity = 0,
  gradientSpan = 1,
  fadeEdges = false,
  fadeBottom,
  showMarkers = false,
  markers,
  dashFromIndex,
  dashArray = "6,4",
  connectNulls = true,
  loading,
  loadingStroke = chartCssVars.foreground,
  loadingStrokeOpacity = 0.5,
  loadingPulseMode,
  loadingStyle = "pulse",
  dither
}) {
  const {
    data,
    renderData,
    xScale,
    innerHeight,
    innerWidth,
    xAccessor,
    lines,
    chartPhase,
    notifyLoadingPulseComplete,
    yDomainTweenDuration
  } = useChartStable();
  const yScale = useYScale(yAxisId);
  const settledYScale = useSettledYScale(yAxisId);
  const {
    handleLoadingPulseComplete,
    pulseMode,
    pulseEpoch,
    showLoadingPulse,
    showSeriesContent
  } = useAreaLoadingPulseState(
    chartPhase,
    loading,
    loadingPulseMode,
    notifyLoadingPulseComplete
  );
  const seriesIndex = useMemo(() => {
    const index = lines.findIndex((line) => line.dataKey === dataKey);
    return index >= 0 ? index : 0;
  }, [lines, dataKey]);
  const seriesConfig = lines.find((line) => line.dataKey === dataKey);
  const plotKey = seriesConfig?.plotKey ?? dataKey;
  const baseKey = seriesConfig?.baseKey;
  const useDataTransitionPath = animate && chartPhase === "ready";
  const dataMorphOptions = {
    chartPhase,
    connectNulls,
    curve,
    durationMs: yDomainTweenDuration,
    innerWidth,
    renderData,
    settledYScale,
    xAccessor,
    xScale,
    yScale
  };
  const { animatedPath: animatedTop, pathD: animatedTopD } = useAnimatedSeriesPath({
    ...dataMorphOptions,
    dataKey: plotKey,
    enabled: useDataTransitionPath,
    hoverKey: dataKey
  });
  const { animatedPath: animatedBase } = useAnimatedSeriesPath({
    ...dataMorphOptions,
    dataKey: baseKey ?? plotKey,
    // Unstacked areas close onto the plot floor: nothing to track.
    renderData: baseKey == null ? NO_ROWS : renderData,
    enabled: useDataTransitionPath && baseKey != null
  });
  const morphFrame = useDataTransitionPath && animatedTop != null;
  const pathRef = useRef(null);
  const hasDashTail = resolveDashTailBounds(dashFromIndex, data.length);
  const { pathLength, pathD } = usePathStrokeMetrics(
    pathRef,
    [
      renderData,
      innerWidth,
      dashFromIndex,
      showLine,
      showSeriesContent,
      showLoadingPulse,
      morphFrame ? animatedTopD : null
    ],
    // Only the dash tail and loading pulse read the metrics; outside the
    // resting "ready" phase keep measuring so a pulse starts on a fresh path.
    hasDashTail || showLoadingPulse || chartPhase !== "ready"
  );
  const uniqueId = useId();
  const gradientId = `area-gradient-${dataKey}-${uniqueId}`;
  const strokeGradientId = `area-stroke-gradient-${dataKey}-${uniqueId}`;
  const edgeMaskId = `area-edge-mask-${dataKey}-${uniqueId}`;
  const edgeGradientId = `${edgeMaskId}-gradient`;
  const isPatternFill = fill.startsWith("url(");
  const ditherConfig = useMemo(() => resolveDither(dither), [dither]);
  const ditherRelative = typeof dither === "object" ? dither.relative ?? 0.35 : 0.35;
  const ditherClipId = `area-dither-clip-${dataKey}-${uniqueId}`;
  const solidFillOpacity = ditherConfig ? ditherConfig.tint : fillOpacity;
  const showSolidFill = isPatternFill || solidFillOpacity > 0;
  const showAreaFill = showSolidFill || ditherConfig !== null;
  const areaFill = isPatternFill ? fill : `url(#${gradientId})`;
  const resolvedStroke = stroke || (isPatternFill ? chartCssVars.linePrimary : fill);
  const getY = useCallback(
    (d) => {
      const value = d[plotKey];
      return typeof value === "number" ? yScale(value) ?? 0 : 0;
    },
    [plotKey, yScale]
  );
  const getY0 = useMemo(
    () => baseKey ? (d) => {
      const value = d[baseKey];
      return typeof value === "number" ? yScale(value) ?? 0 : 0;
    } : void 0,
    [baseKey, yScale]
  );
  const isDefined = useCallback(
    (d) => {
      const value = d[dataKey];
      return typeof value === "number" && Number.isFinite(value);
    },
    [dataKey]
  );
  const pathData = useMemo(
    () => connectNulls ? renderData.filter(isDefined) : renderData,
    [connectNulls, isDefined, renderData]
  );
  const defined = connectNulls ? void 0 : isDefined;
  const fadeSides = resolveFadeSides(fadeEdges);
  const useViewportEdgeFade = fadeSides.any && !isPatternFill;
  let strokePaint = resolvedStroke;
  if (!useViewportEdgeFade && fadeSides.any) {
    strokePaint = `url(#${strokeGradientId})`;
  }
  const highlightEnabled = showHighlight && showLine && !showLoadingPulse && showSeriesContent;
  const showSeriesStroke = showSeriesContent && showLine;
  let visibleStroke = "transparent";
  if (showSeriesStroke && !hasDashTail) {
    visibleStroke = strokePaint;
  }
  const shouldMeasurePath = showLine && (showSeriesContent || showLoadingPulse);
  const showFill = showSeriesContent && showAreaFill;
  const getX = useCallback(
    (d) => xScale(xAccessor(d)) ?? 0,
    [xAccessor, xScale]
  );
  const restingAreaPathD = useMemo(
    () => showFill ? areaClosedD(pathData, {
      curve,
      defined,
      x: getX,
      y: getY,
      y0: getY0,
      yScale
    }) : "",
    [curve, defined, getX, getY, getY0, pathData, showFill, yScale]
  );
  const floorY = yScale.range()[0] ?? innerHeight;
  const areaPathD = useMemo(
    () => morphFrame && animatedTop && showFill ? morphAreaD(animatedTop, animatedBase, floorY, curve) : restingAreaPathD,
    [
      animatedBase,
      animatedTop,
      curve,
      floorY,
      morphFrame,
      restingAreaPathD,
      showFill
    ]
  );
  const strokePathD = shouldMeasurePath ? animatedTopD : "";
  const ditherPathD = useMemo(() => {
    if (!(ditherConfig && showFill)) {
      return "";
    }
    const floor = Math.min(innerHeight, yScale(0) ?? innerHeight);
    const points = pathData.filter(isDefined).map((d) => ({
      x: getX(d),
      y: getY(d),
      y0: getY0 ? getY0(d) : floor
    }));
    return areaDitherPath(points, {
      width: innerWidth,
      cell: ditherConfig.cell,
      gap: ditherConfig.gap,
      gamma: ditherConfig.gamma,
      matrix: ditherConfig.matrix,
      relative: ditherRelative
    });
  }, [
    ditherConfig,
    ditherRelative,
    getX,
    getY,
    getY0,
    innerHeight,
    innerWidth,
    isDefined,
    pathData,
    showFill,
    yScale
  ]);
  const ditherInk = ditherConfig?.color ?? (isPatternFill ? chartCssVars.linePrimary : fill);
  const seriesLayers = <>
      {showFill && showSolidFill ? <path d={areaPathD} fill={areaFill} /> : null}
      {showFill && ditherPathD ? <g data-slot="area-dither" pointerEvents="none">
          <clipPath id={ditherClipId}>
            <path d={areaPathD} />
          </clipPath>
          <path
    clipPath={`url(#${ditherClipId})`}
    d={ditherPathD}
    fill={ditherInk}
    shapeRendering="crispEdges"
  />
        </g> : null}

      {shouldMeasurePath ? <>
          <LinePath
    d={strokePathD}
    innerRef={pathRef}
    stroke={visibleStroke}
    strokeLinecap="round"
    strokeWidth={strokeWidth}
  />
          {showSeriesStroke && hasDashTail ? <SeriesDashTailOverlay
    dashArray={dashArray}
    dashFromIndex={dashFromIndex}
    data={data}
    innerHeight={innerHeight}
    innerWidth={innerWidth}
    pathD={pathD}
    pathLength={pathLength}
    stroke={strokePaint}
    strokeWidth={strokeWidth}
    xAccessor={xAccessor}
    xScale={xScale}
  /> : null}
        </> : null}
    </>;
  const sweepLoading = showLoadingPulse && innerWidth > 0 && loadingStyle === "sweep";
  const pulseLoading = showLoadingPulse && innerWidth > 0 && !sweepLoading;
  return <>
      <AreaGradientDefs
    edgeGradientId={edgeGradientId}
    edgeMaskId={edgeMaskId}
    fadeBottom={fadeBottom}
    fadeEdges={fadeEdges}
    fill={fill}
    fillOpacity={solidFillOpacity}
    gradientId={gradientId}
    gradientSpan={gradientSpan}
    gradientToOpacity={gradientToOpacity}
    innerHeight={innerHeight}
    innerWidth={innerWidth}
    isPatternFill={isPatternFill}
    resolvedStroke={resolvedStroke}
    strokeGradientId={strokeGradientId}
  />

      <SeriesHoverDim
    dimOpacity={0.6}
    enabled={showHighlight}
    seriesIndex={seriesIndex}
  >
        {useViewportEdgeFade ? <g mask={`url(#${edgeMaskId})`}>{seriesLayers}</g> : seriesLayers}
      </SeriesHoverDim>

      {
    /* Highlight segment on hover — isolated hover subscriber. */
  }
      <SeriesHighlightLayer
    enabled={highlightEnabled}
    height={innerHeight}
    pathRef={pathRef}
    stroke={resolvedStroke}
    strokeWidth={strokeWidth}
  />

      {showMarkers && showSeriesContent ? <SeriesMarkers
    animate={animate}
    dataKey={dataKey}
    {...markers}
    fill={markers?.fill ?? resolvedStroke}
    stroke={markers?.stroke ?? markers?.fill ?? resolvedStroke}
  /> : null}

      {sweepLoading ? <LineLoadingSweep
    curve={curve}
    key="loading-sweep"
    mode={pulseMode ?? "loop"}
    onTransitionComplete={handleLoadingPulseComplete}
    stroke={loadingStroke}
    strokeOpacity={loadingStrokeOpacity}
    strokeWidth={strokeWidth}
    withArea
  /> : null}
      {pulseLoading && pathD ? <LineLoadingPulseStroke
    key="loading-pulse"
    loopEpoch={pulseEpoch}
    mode={pulseMode ?? void 0}
    onCycleComplete={handleLoadingPulseComplete}
    pathD={pathD}
    stroke={loadingStroke}
    strokeOpacity={loadingStrokeOpacity}
    strokeWidth={strokeWidth}
  /> : null}
    </>;
}
Area.displayName = "Area";
var area_default = Area;
export {
  Area,
  area_default as default
};
