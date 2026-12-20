"use client";
import { m, useReducedMotion, useSpring } from "motion/react";
import { memo, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  resolveTooltipBoxMotion,
  useChartConfig
} from "../chart-config-context";
import {
  chartCssVars,
  DISCRETE_INTERACTION_LABEL_THRESHOLD,
  useChart,
  useChartPortalContainer,
  useChartStable
} from "../chart-context";
import { formatBandRange, weekdayDateFmt } from "../chart-formatters";
import { registerDatePill } from "../date-pill-store";
import {
  DateTicker
} from "./date-ticker";
import { TooltipBox } from "./tooltip-box";
import { TooltipContent } from "./tooltip-content";
import { TooltipDot } from "./tooltip-dot";
import { TooltipIndicator } from "./tooltip-indicator";
import {
  resolveDatePillVelocity,
  useVelocityStretch
} from "./use-velocity-stretch";
function resolveActivePoint(tooltipData, lines) {
  if (!tooltipData) {
    return null;
  }
  const { activeDataKey, xPositions, yPositions } = tooltipData;
  const hasY = (line2) => yPositions[line2.dataKey] !== void 0;
  const line = lines.find((l) => l.dataKey === activeDataKey && hasY(l)) ?? lines.find(hasY);
  const y = line ? yPositions[line.dataKey] : void 0;
  if (!line || y === void 0) {
    return null;
  }
  return {
    line,
    index: lines.indexOf(line),
    x: xPositions?.[line.dataKey] ?? tooltipData.x,
    y
  };
}
function resolveTopmostPointY(tooltipData, lines) {
  if (!tooltipData) {
    return void 0;
  }
  let topmost;
  for (const line of lines) {
    const y = tooltipData.yPositions[line.dataKey];
    if (y !== void 0 && (topmost === void 0 || y < topmost)) {
      topmost = y;
    }
  }
  return topmost;
}
function resolveBoxPlacement({
  activePoint,
  tooltipData,
  lines,
  margin,
  isHorizontal,
  xWithMargin,
  topOffset
}) {
  if (activePoint) {
    return {
      flipX: xWithMargin,
      replayOnFlip: false,
      x: activePoint.x + margin.left,
      y: activePoint.y + margin.top
    };
  }
  if (isHorizontal) {
    const firstLineDataKey = lines[0]?.dataKey;
    const firstLineY = firstLineDataKey ? tooltipData?.yPositions[firstLineDataKey] ?? 0 : 0;
    return { x: xWithMargin, y: firstLineY + margin.top };
  }
  const top = margin.top + topOffset;
  return { top, x: xWithMargin, y: top };
}
const ChartTooltipInner = memo(function ChartTooltipInner2({
  showDatePill = true,
  datePillAnimation,
  datePillVariant,
  datePillVelocity,
  datePillClassName,
  datePillStyle,
  datePill,
  showCrosshair: showCrosshairProp,
  showDots = true,
  dotVariant = "dot",
  dotSize = 5,
  dotHaloScale,
  dotHaloOpacity,
  dotHaloBlur,
  dotRadiusFraction,
  dotScale = 1,
  dotStrokeWidth,
  indicatorColor: indicatorColorProp,
  indicatorEndColor,
  indicatorEnd = "plot",
  content,
  rows: rowsRenderer,
  dotColor: dotColorProp,
  children,
  className = "",
  container,
  springConfig,
  matchCrosshair = false,
  damping,
  indicatorDasharray,
  indicatorFadeEdges,
  indicatorFadeLength,
  boxSpringConfig,
  panelStyle,
  backgroundColor,
  dateLabels: dateLabelsProp,
  exit = true,
  animateSize = true,
  topOffset = 0
}) {
  const {
    tooltipData,
    width,
    height,
    innerHeight,
    margin,
    columnWidth,
    lines,
    bands,
    xAccessor,
    dateLabels: contextDateLabels,
    containerRef,
    orientation,
    barXAccessor,
    bandWidth,
    squareSnap,
    nearestPointHover
  } = useChart();
  const tooltipBands = useMemo(
    () => (bands ?? []).filter((band) => band.showInTooltip),
    [bands]
  );
  const { tooltipSpring } = useChartConfig();
  const dateLabels = dateLabelsProp ?? contextDateLabels;
  const isHorizontal = orientation === "horizontal";
  const datePillEnabled = showDatePill && !isHorizontal && dateLabels.length > 0;
  useEffect(() => {
    if (!datePillEnabled) {
      return;
    }
    return registerDatePill(container);
  }, [container, datePillEnabled]);
  const showCrosshair = showCrosshairProp ?? !(barXAccessor || nearestPointHover);
  const discreteInteraction = dateLabels.length > DISCRETE_INTERACTION_LABEL_THRESHOLD;
  const resolvedDotSize = useMemo(() => {
    if (dotVariant !== "ring" || !bandWidth || lines.length === 0) {
      return dotSize * dotScale;
    }
    const seriesCount = lines.length;
    const gap = squareSnap?.groupGap ?? (seriesCount > 1 ? 4 : 0);
    const squareSize = (bandWidth - gap * (seriesCount - 1)) / seriesCount;
    return squareSize / 2 * dotScale;
  }, [
    bandWidth,
    dotScale,
    dotSize,
    dotVariant,
    lines.length,
    squareSnap?.groupGap
  ]);
  const boxMotion = useMemo(() => {
    if (boxSpringConfig) {
      return {
        animate: !discreteInteraction,
        springConfig: boxSpringConfig
      };
    }
    if (matchCrosshair) {
      return {
        animate: !discreteInteraction,
        springConfig: springConfig ?? tooltipSpring
      };
    }
    return resolveTooltipBoxMotion(damping);
  }, [
    boxSpringConfig,
    damping,
    discreteInteraction,
    matchCrosshair,
    springConfig,
    tooltipSpring
  ]);
  const visible = tooltipData !== null;
  const x = tooltipData?.x ?? 0;
  const xWithMargin = x + margin.left;
  const activePoint = nearestPointHover ? resolveActivePoint(tooltipData, lines) : null;
  const boxPlacement = resolveBoxPlacement({
    activePoint,
    tooltipData,
    lines,
    margin,
    isHorizontal,
    xWithMargin,
    topOffset
  });
  const tooltipRows = useMemo(() => {
    if (!tooltipData) {
      return [];
    }
    if (rowsRenderer) {
      return rowsRenderer(tooltipData.point);
    }
    const rowLines = lines.filter(
      (line) => Number.isFinite(tooltipData.point[line.dataKey])
    );
    const rows = rowLines.map((line) => ({
      color: line.stroke,
      label: line.dataKey,
      value: tooltipData.point[line.dataKey] ?? 0
    }));
    for (const band of tooltipBands) {
      const value = formatBandRange(
        tooltipData.point,
        band.upperKey,
        band.lowerKey
      );
      if (value != null) {
        rows.push({ color: band.color, label: band.label, value });
      }
    }
    return rows;
  }, [tooltipData, lines, tooltipBands, rowsRenderer, nearestPointHover]);
  const bandDots = useMemo(() => {
    const lineKeys = new Set(lines.map((line) => line.dataKey));
    const seen = /* @__PURE__ */ new Set();
    const dots = [];
    for (const band of tooltipBands) {
      for (const key of [band.upperKey, band.lowerKey]) {
        if (lineKeys.has(key) || seen.has(key)) {
          continue;
        }
        seen.add(key);
        dots.push({ key, color: band.color });
      }
    }
    return dots;
  }, [lines, tooltipBands]);
  const resolveDotColor = useMemo(() => {
    return (line, index) => {
      if (rowsRenderer && tooltipRows[index]?.color) {
        return tooltipRows[index].color;
      }
      if (dotColorProp != null) {
        if (typeof dotColorProp === "function" && tooltipData) {
          return dotColorProp(tooltipData.point, line);
        }
        if (typeof dotColorProp === "string") {
          return dotColorProp;
        }
      }
      return line.stroke;
    };
  }, [dotColorProp, rowsRenderer, tooltipData, tooltipRows]);
  const indicatorColor = useMemo(() => {
    if (indicatorColorProp == null) {
      return chartCssVars.crosshair;
    }
    if (typeof indicatorColorProp === "function") {
      return tooltipData ? indicatorColorProp(tooltipData.point) : chartCssVars.crosshair;
    }
    return indicatorColorProp;
  }, [indicatorColorProp, tooltipData]);
  const indicatorBottom = indicatorEnd === "point" ? resolveTopmostPointY(tooltipData, lines) : void 0;
  const title = useMemo(() => {
    if (!tooltipData) {
      return void 0;
    }
    if (barXAccessor) {
      return barXAccessor(tooltipData.point);
    }
    return weekdayDateFmt.format(xAccessor(tooltipData.point));
  }, [tooltipData, barXAccessor, xAccessor]);
  const tooltipContent = <>
      {
    /* Crosshair indicator - rendered as SVG overlay. The indicator has no
       exit animation (it unmounts when hidden), so the overlay is only
       mounted while hovering. */
  }
      {showCrosshair && visible && <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-visible"
    data-slot="tooltip-crosshair"
    height="100%"
    width="100%"
  >
          <g transform={`translate(${margin.left},${margin.top})`}>
            <TooltipIndicator
    animate={!discreteInteraction}
    bottom={indicatorBottom}
    colorEdge={indicatorColor}
    colorEnd={indicatorEndColor}
    colorMid={indicatorColor}
    columnWidth={columnWidth}
    fadeEdges={indicatorDasharray ? "none" : indicatorFadeEdges ?? "both"}
    fadeLength={indicatorFadeLength}
    height={innerHeight}
    springConfig={springConfig}
    strokeDasharray={indicatorDasharray}
    visible={visible}
    width="line"
    x={x}
  />
          </g>
        </svg>}

      {
    /* Dots on bars/lines - show for vertical charts only */
  }
      {showDots && visible && !isHorizontal && <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 overflow-visible"
    data-slot="tooltip-dots"
    height="100%"
    width="100%"
  >
          <g transform={`translate(${margin.left},${margin.top})`}>
            {nearestPointHover ? (
    // One dot that springs between points (any series) instead of
    // one per series mounting / unmounting as rows change.
    activePoint && <TooltipDot
      animate={!discreteInteraction}
      color={resolveDotColor(activePoint.line, activePoint.index)}
      cornerRadiusFraction={dotVariant === "ring" ? dotRadiusFraction : void 0}
      haloBlur={dotHaloBlur}
      haloOpacity={dotHaloOpacity}
      haloScale={dotHaloScale}
      size={resolvedDotSize}
      springConfig={springConfig}
      strokeColor={chartCssVars.background}
      strokeWidth={dotStrokeWidth}
      variant={dotVariant}
      visible={visible}
      x={activePoint.x}
      y={activePoint.y}
    />
  ) : lines.map((line, index) => {
    const lineY = tooltipData?.yPositions[line.dataKey];
    if (lineY === void 0) {
      return null;
    }
    return <TooltipDot
      animate={!discreteInteraction}
      color={resolveDotColor(line, index)}
      cornerRadiusFraction={dotVariant === "ring" ? dotRadiusFraction : void 0}
      haloBlur={dotHaloBlur}
      haloOpacity={dotHaloOpacity}
      haloScale={dotHaloScale}
      key={line.dataKey}
      size={resolvedDotSize}
      springConfig={springConfig}
      strokeColor={chartCssVars.background}
      strokeWidth={dotStrokeWidth}
      variant={dotVariant}
      visible={visible}
      x={tooltipData?.xPositions?.[line.dataKey] ?? x}
      y={lineY}
    />;
  })}
            {bandDots.map((dot) => {
    const y = tooltipData?.yPositions[dot.key];
    if (y == null) {
      return null;
    }
    return <TooltipDot
      animate={!discreteInteraction}
      color={typeof dotColorProp === "string" ? dotColorProp : dot.color}
      cornerRadiusFraction={dotVariant === "ring" ? dotRadiusFraction : void 0}
      haloBlur={dotHaloBlur}
      haloOpacity={dotHaloOpacity}
      haloScale={dotHaloScale}
      key={`band-${dot.key}`}
      size={resolvedDotSize}
      springConfig={springConfig}
      strokeColor={chartCssVars.background}
      strokeWidth={dotStrokeWidth}
      variant={dotVariant}
      visible={visible}
      x={x}
      y={y}
    />;
  })}
          </g>
        </svg>}

      {
    /* Tooltip Box */
  }
      <TooltipBox
    animate={boxMotion.animate}
    animateSize={animateSize}
    backgroundColor={backgroundColor}
    className={className}
    containerHeight={height}
    containerRef={containerRef}
    containerWidth={width}
    exit={exit}
    panelStyle={panelStyle}
    springConfig={boxMotion.springConfig}
    {...boxPlacement}
    visible={visible}
  >
        {content && tooltipData ? content({
    point: tooltipData.point,
    index: tooltipData.index
  }) : !content && <TooltipContent rows={tooltipRows} title={title}>
                {children}
              </TooltipContent>}
      </TooltipBox>

      {
    /* Date/Category Ticker - only show for vertical charts */
  }
      <DatePillTracker
    animation={datePillAnimation}
    className={datePillClassName}
    currentIndex={tooltipData?.index ?? 0}
    discreteInteraction={discreteInteraction}
    enabled={datePillEnabled}
    labels={dateLabels}
    point={tooltipData?.point}
    render={datePill}
    springConfig={springConfig}
    style={datePillStyle}
    variant={datePillVariant}
    velocity={datePillVelocity}
    visible={visible}
    xWithMargin={xWithMargin}
  />
    </>;
  return createPortal(tooltipContent, container);
});
function ChartTooltip(props) {
  const { containerRef } = useChartStable();
  const container = useChartPortalContainer(containerRef);
  if (!container) {
    return null;
  }
  return <ChartTooltipInner {...props} container={container} />;
}
ChartTooltip.displayName = "ChartTooltip";
function DatePillTracker(props) {
  if (!(props.enabled && props.visible && props.labels.length > 0)) {
    return null;
  }
  return <DatePillTrackerInner {...props} />;
}
function DatePillTrackerInner({
  labels,
  currentIndex,
  xWithMargin,
  discreteInteraction,
  springConfig,
  visible,
  point,
  animation,
  className,
  style,
  render,
  variant,
  velocity
}) {
  const { tooltipSpring } = useChartConfig();
  const reduceMotion = useReducedMotion() === true;
  const effectiveSpring = springConfig ?? tooltipSpring;
  const animatedX = useSpring(xWithMargin, effectiveSpring);
  const swell = useVelocityStretch(
    animatedX,
    reduceMotion || discreteInteraction ? null : resolveDatePillVelocity(velocity)
  );
  if (!discreteInteraction) {
    animatedX.set(xWithMargin);
  }
  useEffect(() => {
    animatedX.set(xWithMargin);
  }, [animatedX, visible]);
  return <m.div
    className="pointer-events-none absolute z-50 w-max"
    style={{
      left: discreteInteraction ? xWithMargin : animatedX,
      transform: "translateX(-50%)",
      bottom: 4
    }}
  >
      <m.div style={{ scaleX: swell.scaleX, scaleY: swell.scaleY }}>
        {render && point ? render({
    label: labels[currentIndex] ?? "",
    index: currentIndex,
    point
  }) : <DateTicker
    animation={animation}
    className={className}
    currentIndex={currentIndex}
    labels={labels}
    style={style}
    variant={variant}
    visible={visible}
  />}
      </m.div>
    </m.div>;
}
var chart_tooltip_default = ChartTooltip;
export {
  ChartTooltip,
  chart_tooltip_default as default
};
