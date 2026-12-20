"use client";
import {
  scaleBand,
  scaleLinear
} from "d3-scale";
import { domAnimation, LazyMotion } from "motion/react";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "../../lib/utils";
import { DEFAULT_ANIMATION_EASING } from "./animation";
import { topSquareCenterY } from "./bar-squares-layout";
import {
  forEachChartChild,
  isClipExcludedComponent,
  isPostOverlayComponent,
  isUnderlayComponent,
  isUnresolvedLazyChartChild,
  renderKeyedChartLayers,
  resolveChartChildElement
} from "./chart-child-passthrough";
import {
  ChartProvider,
  isNonSeriesChartChild,
  useStableMargin
} from "./chart-context";
import { isGradientDefComponent, isPatternDefComponent } from "./chart-defs";
import { shortDateFmt } from "./chart-formatters";
import { ParentSize } from "./chart-parent-size";
import {
  DEFAULT_CHART_LIFECYCLE,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  resolveRestingChartPhase
} from "./chart-phase";
import { BarLoadingSkeleton } from "./loading-sweep";
import { localPoint } from "./local-point";
import { useReferenceAreaConfigs } from "./reference-area-config";
import { useAnimatedYDomains } from "./use-animated-y-domains";
import { useScheduledTooltip } from "./use-scheduled-tooltip";
import {
  buildYScalesForLines,
  DEFAULT_Y_AXIS_ID,
  getPrimaryYScale,
  normalizeYAxisId,
  wrapSingleYScale
} from "./y-axis-scales";
import {
  collectBarValueExtents,
  computeDivergingStackOffsets,
  resolveBarValueDomain,
  stackSegmentPosition
} from "./y-domain-utils";
const FALLBACK_LOADING_BARS = 12;
const DEFAULT_MARGIN = { top: 40, right: 40, bottom: 40, left: 40 };
function isSeriesOverlayComponent(child) {
  const childType = child.type;
  const componentName = typeof child.type === "function" ? childType.displayName || childType.name || "" : "";
  return componentName === "TrendLine";
}
function partitionBarChartLayers(children) {
  const defs = [];
  const clipExcluded = [];
  const underlay = [];
  const preOverlay = [];
  const seriesOverlay = [];
  const postOverlay = [];
  let hasPendingLazy = false;
  forEachChartChild(children, (child) => {
    const resolvedChild = resolveChartChildElement(child);
    if (isUnresolvedLazyChartChild(resolvedChild)) {
      hasPendingLazy = true;
    }
    if (isGradientDefComponent(resolvedChild)) {
      defs.push(child);
    } else if (isPatternDefComponent(resolvedChild)) {
      preOverlay.push(child);
    } else if (isPostOverlayComponent(resolvedChild)) {
      postOverlay.push(child);
    } else if (isClipExcludedComponent(resolvedChild)) {
      clipExcluded.push(child);
    } else if (isUnderlayComponent(resolvedChild)) {
      underlay.push(child);
    } else if (isSeriesOverlayComponent(resolvedChild)) {
      seriesOverlay.push(child);
    } else {
      preOverlay.push(child);
    }
  });
  return {
    defs,
    clipExcluded: renderKeyedChartLayers(clipExcluded),
    underlay: renderKeyedChartLayers(underlay),
    preOverlay: renderKeyedChartLayers(preOverlay),
    seriesOverlay: renderKeyedChartLayers(seriesOverlay),
    postOverlay: renderKeyedChartLayers(postOverlay),
    hasPendingLazy
  };
}
function extractBarConfigs(children) {
  const configs = [];
  forEachChartChild(children, (child) => {
    const childType = child.type;
    if (childType.__isBarDepthLayer) {
      return;
    }
    const componentName = typeof child.type === "function" ? childType.displayName || childType.name || "" : "";
    if (componentName === "TrendLine" || isNonSeriesChartChild(child)) {
      return;
    }
    const props = child.props;
    const isBarComponent = componentName === "Bar" || componentName === "BarSquares" || props && typeof props.dataKey === "string" && props.dataKey.length > 0;
    if (isBarComponent && props?.dataKey) {
      const dotColor = props.stroke || props.fill || "var(--chart-line-primary)";
      configs.push({
        dataKey: props.dataKey,
        stroke: dotColor,
        strokeWidth: 0,
        yAxisId: props.yAxisId,
        baseKey: props.baseKey
      });
    }
  });
  return configs;
}
function extractOverlayDomainKeys(children) {
  const configs = [];
  forEachChartChild(children, (child) => {
    const childType = child.type;
    if (typeof childType.__barDomainKeys !== "function") {
      return;
    }
    configs.push({
      keys: childType.__barDomainKeys(child.props),
      barKey: childType.__barKey?.(child.props)
    });
  });
  return configs;
}
function ChartInner(props) {
  const { width, height } = props;
  if (width < 10 || height < 10) {
    return null;
  }
  return <ChartCore {...props} />;
}
const ChartCore = memo(function ChartCore2({
  width,
  height,
  data,
  xDataKey,
  margin,
  animationDuration,
  animationEasing,
  enterTransition,
  revealSignature = "",
  barGap,
  barWidthProp,
  orientation,
  stacked,
  stackGap,
  squareSnap,
  children,
  containerRef,
  onPhaseChange,
  status,
  loadingFill,
  yDomainTween,
  yDomainTweenDuration
}) {
  const { tooltipData, setTooltipData, scheduleTooltip, clearTooltip } = useScheduledTooltip();
  const [isLoaded, setIsLoaded] = useState(
    () => animationDuration <= 0 && status !== "loading"
  );
  const [revealEpoch, setRevealEpoch] = useState(1);
  const hoveredBarIndex = tooltipData?.index ?? null;
  const isHorizontal = orientation === "horizontal";
  const linesSignature = useMemo(
    () => JSON.stringify(extractBarConfigs(children)),
    [children]
  );
  const lines = useMemo(
    () => JSON.parse(linesSignature),
    [linesSignature]
  );
  const overlayDomainsSignature = useMemo(
    () => JSON.stringify(extractOverlayDomainKeys(children)),
    [children]
  );
  const overlayDomains = useMemo(
    () => JSON.parse(overlayDomainsSignature),
    [overlayDomainsSignature]
  );
  const effectiveLoadingFill = loadingFill ?? lines[0]?.stroke ?? "var(--foreground)";
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const categoryAccessor = useCallback(
    (d) => {
      const value = d[xDataKey];
      if (value instanceof Date) {
        return shortDateFmt.format(value);
      }
      return String(value ?? "");
    },
    [xDataKey]
  );
  const xAccessorDate = useCallback(
    (d) => {
      const value = d[xDataKey];
      if (value instanceof Date) {
        return value;
      }
      return /* @__PURE__ */ new Date();
    },
    [xDataKey]
  );
  const categoryScale = useMemo(() => {
    const domain = data.map((d) => categoryAccessor(d));
    const range = isHorizontal ? [0, innerHeight] : [0, innerWidth];
    return scaleBand().domain(domain).range(range).padding(barGap);
  }, [innerWidth, innerHeight, data, categoryAccessor, barGap, isHorizontal]);
  const bandWidth = barWidthProp ?? categoryScale.bandwidth();
  const domainKeys = useCallback(
    (dataKeys) => {
      if (stacked) {
        return dataKeys;
      }
      const baseKeys = lines.flatMap(
        (line) => line.baseKey && dataKeys.includes(line.dataKey) ? [line.baseKey] : []
      );
      const overlayKeys = overlayDomains.flatMap(
        ({ keys, barKey }) => dataKeys.includes(barKey ?? lines[0]?.dataKey ?? "") ? keys : []
      );
      return [...dataKeys, ...baseKeys, ...overlayKeys];
    },
    [lines, overlayDomains, stacked]
  );
  const valueExtents = useMemo(
    () => collectBarValueExtents(
      data,
      domainKeys(lines.map((line) => line.dataKey)),
      stacked
    ),
    [data, domainKeys, lines, stacked]
  );
  const valueScale = useMemo(() => {
    const range = isHorizontal ? [0, innerWidth] : [innerHeight, 0];
    return scaleLinear().domain(resolveBarValueDomain(valueExtents)).nice().range(range);
  }, [innerWidth, innerHeight, valueExtents, isHorizontal]);
  const yScales = useMemo(() => {
    if (isHorizontal) {
      return wrapSingleYScale(valueScale);
    }
    return buildYScalesForLines({
      lines,
      data,
      innerHeight,
      resolveDomain: (dataKeys) => resolveBarValueDomain(
        collectBarValueExtents(data, domainKeys(dataKeys), stacked)
      )
    });
  }, [data, domainKeys, innerHeight, isHorizontal, lines, stacked, valueScale]);
  const primaryYScale = getPrimaryYScale(yScales, valueScale);
  const stackOffsets = useMemo(
    () => stacked ? computeDivergingStackOffsets(
      data,
      lines.map((line) => line.dataKey)
    ) : void 0,
    [data, lines, stacked]
  );
  const columnWidth = useMemo(() => {
    if (data.length < 1) {
      return 0;
    }
    return isHorizontal ? innerHeight / data.length : innerWidth / data.length;
  }, [innerWidth, innerHeight, data.length, isHorizontal]);
  const dateLabels = useMemo(
    () => data.map((d) => categoryAccessor(d)),
    [data, categoryAccessor]
  );
  const fakeTimeScale = useMemo(() => {
    const now = Date.now();
    const start = now - data.length * 24 * 60 * 60 * 1e3;
    const scale = {
      ...categoryScale,
      domain: () => [new Date(start), new Date(now)],
      range: () => [0, innerWidth],
      invert: (x) => new Date(start + x / innerWidth * (now - start)),
      copy: () => scale
    };
    return scale;
  }, [categoryScale, innerWidth, data.length]);
  const [revealKey, setRevealKey] = useState({
    animationDuration,
    revealSignature,
    status
  });
  if (revealKey.animationDuration !== animationDuration || revealKey.revealSignature !== revealSignature || revealKey.status !== status) {
    setRevealKey({ animationDuration, revealSignature, status });
    setRevealEpoch((n) => n + 1);
    setIsLoaded(animationDuration <= 0 && status !== "loading");
  }
  useEffect(() => {
    if (status === "loading") {
      return;
    }
    const staggerMs = data.length > 1 ? animationDuration * 0.4 : 0;
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, animationDuration + staggerMs);
    return () => clearTimeout(timer);
  }, [animationDuration, revealSignature, status]);
  useEffect(() => {
    onPhaseChange?.(isLoaded ? "ready" : "revealing");
  }, [isLoaded, onPhaseChange]);
  const targetDomainsByAxis = useMemo(() => {
    const domains = {};
    for (const [axisId, scale] of Object.entries(yScales)) {
      domains[axisId] = scale.domain();
    }
    return domains;
  }, [yScales]);
  let domainPhase = "revealing";
  if (status === "loading") {
    domainPhase = "loading";
  } else if (isLoaded) {
    domainPhase = "ready";
  }
  const animatedDomainsByAxis = useAnimatedYDomains({
    chartPhase: domainPhase,
    durationMs: yDomainTweenDuration,
    enabled: yDomainTween,
    skeletonByAxis: targetDomainsByAxis,
    targetByAxis: targetDomainsByAxis,
    tweenOnTargetChange: yDomainTween
  });
  const liveYScales = useMemo(() => {
    if (animatedDomainsByAxis === targetDomainsByAxis) {
      return yScales;
    }
    const scales = {};
    for (const [axisId, scale] of Object.entries(yScales)) {
      const domain = animatedDomainsByAxis[axisId];
      scales[axisId] = domain ? scale.copy().domain(domain) : scale;
    }
    return scales;
  }, [animatedDomainsByAxis, targetDomainsByAxis, yScales]);
  const liveValueScale = isHorizontal ? liveYScales[DEFAULT_Y_AXIS_ID] ?? valueScale : getPrimaryYScale(liveYScales, valueScale);
  const handleMouseMove = useCallback(
    (event) => {
      const point = localPoint(event);
      if (!point) {
        return;
      }
      const pos = isHorizontal ? point.y - margin.top : point.x - margin.left;
      const bandIndex = Math.floor(pos / columnWidth);
      const clampedIndex = Math.max(0, Math.min(data.length - 1, bandIndex));
      const d = data[clampedIndex];
      if (!d) {
        return;
      }
      const yPositions = {};
      const xPositions = {};
      const barPos = categoryScale(categoryAccessor(d)) ?? 0;
      if (isHorizontal) {
        const seriesCount = lines.length;
        const groupGap = seriesCount > 1 ? 4 : 0;
        const individualBarHeight = seriesCount > 0 ? (bandWidth - groupGap * (seriesCount - 1)) / seriesCount : bandWidth;
        if (stacked) {
          for (const line of lines) {
            const value = d[line.dataKey];
            if (typeof value === "number") {
              const offset = stackOffsets?.get(clampedIndex)?.get(line.dataKey) ?? 0;
              const axisScale = yScales[normalizeYAxisId(line.yAxisId)] ?? valueScale;
              xPositions[line.dataKey] = axisScale(offset + value) ?? 0;
              yPositions[line.dataKey] = barPos + bandWidth / 2;
            }
          }
        } else {
          lines.forEach((line, idx) => {
            const value = d[line.dataKey];
            if (typeof value === "number") {
              const axisScale = yScales[normalizeYAxisId(line.yAxisId)] ?? valueScale;
              xPositions[line.dataKey] = axisScale(value) ?? 0;
              yPositions[line.dataKey] = barPos + idx * (individualBarHeight + groupGap) + individualBarHeight / 2;
            }
          });
        }
      } else if (stacked) {
        const lineKeys = lines.map((line) => line.dataKey);
        for (const line of lines) {
          const value = d[line.dataKey];
          if (typeof value === "number") {
            const offset = stackOffsets?.get(clampedIndex)?.get(line.dataKey) ?? 0;
            const axisScale = yScales[normalizeYAxisId(line.yAxisId)] ?? primaryYScale;
            const { index } = stackSegmentPosition(d, lineKeys, line.dataKey);
            const gapShift = index * stackGap;
            const endY = axisScale(offset + value) ?? 0;
            yPositions[line.dataKey] = value >= 0 ? endY - gapShift : endY + gapShift;
          }
        }
      } else {
        const seriesCount = lines.length;
        const groupGap = seriesCount > 1 ? 4 : 0;
        const individualBarWidth = seriesCount > 0 ? (bandWidth - groupGap * (seriesCount - 1)) / seriesCount : bandWidth;
        lines.forEach((line, idx) => {
          const value = d[line.dataKey];
          if (typeof value === "number") {
            const axisScale = yScales[normalizeYAxisId(line.yAxisId)] ?? primaryYScale;
            const baselineY = axisScale(0) ?? innerHeight;
            const valueY = axisScale(value) ?? 0;
            const barLengthPx = baselineY - valueY;
            if (squareSnap && !isHorizontal && value > 0) {
              yPositions[line.dataKey] = topSquareCenterY({
                baselineY,
                barLengthPx,
                squareSize: individualBarWidth,
                gap: squareSnap.squareGap,
                fit: squareSnap.fit
              });
            } else {
              yPositions[line.dataKey] = valueY;
            }
            xPositions[line.dataKey] = barPos + idx * (individualBarWidth + groupGap) + individualBarWidth / 2;
          }
        });
      }
      let tooltipX;
      if (isHorizontal) {
        const maxX = Math.max(...Object.values(xPositions), valueScale(0) ?? 0);
        tooltipX = maxX;
      } else {
        tooltipX = barPos + bandWidth / 2;
      }
      scheduleTooltip({
        point: d,
        index: clampedIndex,
        x: tooltipX,
        yPositions,
        xPositions: Object.keys(xPositions).length > 0 ? xPositions : void 0
      });
    },
    [
      categoryScale,
      valueScale,
      data,
      lines,
      margin.left,
      margin.top,
      categoryAccessor,
      columnWidth,
      bandWidth,
      isHorizontal,
      stacked,
      stackGap,
      scheduleTooltip,
      yScales,
      primaryYScale,
      squareSnap,
      innerHeight,
      stackOffsets
    ]
  );
  const handleMouseLeave = useCallback(() => {
    clearTooltip();
  }, [clearTooltip]);
  const canInteract = isLoaded;
  const memoLayers = useMemo(
    () => partitionBarChartLayers(children),
    [children]
  );
  const layers = memoLayers.hasPendingLazy ? partitionBarChartLayers(children) : memoLayers;
  const referenceAreas = useReferenceAreaConfigs(children);
  const contextValue = {
    ...DEFAULT_CHART_LIFECYCLE,
    chartPhase: resolveRestingChartPhase(status),
    chartStatus: status,
    data,
    renderData: data,
    xScale: fakeTimeScale,
    yScale: liveValueScale,
    yScales: liveYScales,
    yDomainTweenDuration,
    yDomainTargetByAxis: targetDomainsByAxis,
    width,
    height,
    innerWidth,
    innerHeight,
    margin,
    columnWidth,
    tooltipData,
    setTooltipData,
    containerRef,
    lines,
    referenceAreas,
    isLoaded,
    animationDuration,
    animationEasing,
    enterTransition,
    revealEpoch,
    xAccessor: xAccessorDate,
    dateLabels,
    // Bar-specific properties
    barScale: categoryScale,
    bandWidth,
    hoveredBarIndex,
    barXAccessor: categoryAccessor,
    orientation,
    stacked,
    stackOffsets,
    squareSnap
  };
  return <ChartProvider value={contextValue}>
      <svg
    aria-hidden="true"
    className="overflow-visible"
    height={height}
    width={width}
  >
        {
    /* Gradient and pattern definitions */
  }
        {layers.defs.length > 0 && <defs>{layers.defs}</defs>}

        <rect fill="transparent" height={height} width={width} x={0} y={0} />

        {
    /* biome-ignore lint/a11y/noStaticElementInteractions: Chart interaction area */
  }
        <g
    onMouseLeave={canInteract ? handleMouseLeave : void 0}
    onMouseMove={canInteract ? handleMouseMove : void 0}
    style={{ cursor: canInteract ? "crosshair" : "default" }}
    transform={`translate(${margin.left},${margin.top})`}
  >
          {
    /* Background rect for mouse event detection */
  }
          <rect
    fill="transparent"
    height={innerHeight}
    width={innerWidth}
    x={0}
    y={0}
  />

          {layers.clipExcluded}
          {layers.underlay}
          {status === "loading" ? <BarLoadingSkeleton
    barCount={data.length || FALLBACK_LOADING_BARS}
    fill={effectiveLoadingFill}
    innerHeight={innerHeight}
    innerWidth={innerWidth}
  /> : <>
              {layers.preOverlay}
              {layers.seriesOverlay}
            </>}

          {
    /* Markers rendered last so they're on top for interaction */
  }
          {layers.postOverlay}
        </g>
      </svg>
    </ChartProvider>;
});
function BarChart({
  data,
  xDataKey = "name",
  margin: marginProp,
  animationDuration = 1100,
  animationEasing = DEFAULT_ANIMATION_EASING,
  enterTransition,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  barGap = 0.2,
  barWidth,
  orientation = "vertical",
  stacked = false,
  stackGap = 0,
  squareSnap,
  children,
  onPhaseChange,
  status = "ready",
  loadingFill,
  yDomainTween = true,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS
}) {
  const containerRef = useRef(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });
  return <LazyMotion features={domAnimation}>
      <div
    className={cn("relative w-full overflow-visible", className)}
    ref={containerRef}
    style={{ aspectRatio }}
  >
        <ParentSize debounceTime={10}>
          {({ width, height }) => <ChartInner
    animationDuration={animationDuration}
    animationEasing={animationEasing}
    barGap={barGap}
    barWidthProp={barWidth}
    containerRef={containerRef}
    data={data}
    enterTransition={enterTransition}
    height={height}
    loadingFill={loadingFill}
    margin={margin}
    onPhaseChange={onPhaseChange}
    orientation={orientation}
    revealSignature={revealSignature}
    squareSnap={squareSnap}
    stacked={stacked}
    stackGap={stackGap}
    status={status}
    width={width}
    xDataKey={xDataKey}
    yDomainTween={yDomainTween}
    yDomainTweenDuration={yDomainTweenDuration}
  >
              {children}
            </ChartInner>}
        </ParentSize>
      </div>
    </LazyMotion>;
}
BarChart.displayName = "BarChart";
var bar_chart_default = BarChart;
export {
  BarChart,
  bar_chart_default as default
};
