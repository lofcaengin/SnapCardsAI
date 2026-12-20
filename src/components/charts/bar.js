"use client";
import { m, useReducedMotion } from "motion/react";
import { memo, useId, useMemo } from "react";
import { barDepthAndRise, barDepthMaxDepth } from "./bar-depth-geometry";
import {
  getBarValueLabelLayout
} from "./bar-value-label-layout";
import {
  chartCssVars,
  useChartHover,
  useChartStable,
  useSettledYScale
} from "./chart-context";
import { valueLabelFmt } from "./chart-formatters";
import { useChartLegendHover } from "./chart-legend-hover";
import {
  barDitherPath,
  resolveDither
} from "./dither/dither-core";
import { dataMorphTransition, transitionWithDelay } from "./motion-utils";
import { useDrawnKeys } from "./use-drawn-keys";
import { stackSegmentPosition } from "./y-domain-utils";
function barDepthPerspectiveRise(barScale, bandWidth, barXAccessor, innerWidth, datum, topY, baselineY) {
  const centerX = innerWidth / 2;
  if (centerX <= 0) {
    return 0;
  }
  const step = barScale.step?.() ?? bandWidth;
  const maxDepth = barDepthMaxDepth(step, bandWidth);
  const bandX = barScale(barXAccessor(datum)) ?? 0;
  const cx = bandX + bandWidth / 2;
  const absOffset = Math.min(1, Math.abs((cx - centerX) / centerX));
  const naturalHeight = Math.abs(baselineY - topY);
  return barDepthAndRise(absOffset, naturalHeight, maxDepth).perspectiveRise;
}
function ditherTint(color, tint) {
  if (tint <= 0 || color.startsWith("url(")) {
    return "transparent";
  }
  return `color-mix(in oklch, ${color} ${Math.round(tint * 100)}%, transparent)`;
}
function denseEdge(bar, growOrigin, isHorizontal) {
  if (isHorizontal) {
    return growOrigin <= bar.x + bar.width / 2 ? "right" : "left";
  }
  return growOrigin >= bar.y + bar.height / 2 ? "top" : "bottom";
}
function barLayers({
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth = 0
}) {
  const layers = [{ key: "fill", fill, inset: 0 }];
  if (pattern) {
    layers.push({ key: "pattern", fill: pattern, inset: 0 });
  }
  if (insideStrokeWidth > 0) {
    layers.push({
      key: "inside-stroke",
      fill: "none",
      stroke: insideStroke ?? fill,
      strokeWidth: insideStrokeWidth,
      inset: insideStrokeWidth / 2
    });
  }
  return layers;
}
function motionRect(rect) {
  return {
    attrX: rect.x,
    attrY: rect.y,
    width: rect.width,
    height: rect.height
  };
}
function collapsedBarBox(bar, isHorizontal) {
  return isHorizontal ? { x: bar.growOrigin, y: bar.y, width: 0, height: bar.height } : { x: bar.x, y: bar.growOrigin, width: bar.width, height: 0 };
}
function insetRect(rect, inset) {
  if (inset === 0) {
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
  }
  return {
    x: rect.x + inset,
    y: rect.y + inset,
    width: Math.max(0, rect.width - inset * 2),
    height: Math.max(0, rect.height - inset * 2)
  };
}
function AnimatedBar({
  x,
  y,
  width,
  height,
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth,
  rx,
  ry,
  index,
  isFaded,
  animationType,
  fadedOpacity,
  staggerDelay,
  enterTransition,
  revealEpoch,
  isHorizontal,
  growOrigin,
  valueLabel,
  valueLabelColor,
  labelX,
  labelY,
  labelTransform,
  valueLabelClassName
}) {
  const enterAnim = transitionWithDelay(enterTransition, index * staggerDelay);
  const layers = barLayers({ fill, pattern, insideStroke, insideStrokeWidth });
  const label = valueLabel ? <m.text
    animate={{ opacity: isFaded ? fadedOpacity : 1 }}
    className={valueLabelClassName}
    dominantBaseline="middle"
    fill={valueLabelColor}
    fontSize={12}
    fontWeight={600}
    initial={{ opacity: 0 }}
    textAnchor="middle"
    transform={labelTransform}
    transition={enterAnim}
    x={labelX}
    y={labelY}
  >
      {valueLabel}
    </m.text> : null;
  if (animationType === "fade") {
    return <g>
        <m.g
      animate={{
        opacity: isFaded ? fadedOpacity : 1,
        filter: "blur(0px)"
      }}
      initial={{ opacity: 0, filter: "blur(2px)" }}
      key={`fade-${index}-${revealEpoch}`}
      transition={enterAnim}
    >
          {layers.map((layer) => <rect
      fill={layer.fill}
      key={layer.key}
      rx={Math.max(0, rx - layer.inset)}
      ry={Math.max(0, ry - layer.inset)}
      stroke={layer.stroke}
      strokeWidth={layer.strokeWidth}
      {...insetRect({ x, y, width, height }, layer.inset)}
    />)}
        </m.g>
        {label}
      </g>;
  }
  const initial = isHorizontal ? { width: 0, height, x: growOrigin, y } : { width, height: 0, x, y: growOrigin };
  const target = isHorizontal ? { width, height, x, y } : { width, height, x, y };
  return <g
    opacity={isFaded ? fadedOpacity : 1}
    style={{ transition: "opacity 0.15s ease-in-out" }}
  >
      {layers.map((layer) => <m.rect
    animate={motionRect(insetRect(target, layer.inset))}
    fill={layer.fill}
    initial={motionRect(insetRect(initial, layer.inset))}
    key={`grow-${layer.key}-${index}-${revealEpoch}`}
    rx={Math.max(0, rx - layer.inset)}
    ry={Math.max(0, ry - layer.inset)}
    stroke={layer.stroke}
    strokeWidth={layer.strokeWidth}
    transition={enterAnim}
  />)}
      {label}
    </g>;
}
const STATIC_BAR_STYLE = {
  cursor: "default",
  transition: "opacity 0.15s ease-in-out"
};
const STATIC_LABEL_STYLE = { transition: "opacity 0.15s ease-in-out" };
const StaticBar = memo(function StaticBar2({
  geometry,
  fill,
  pattern,
  insideStroke,
  insideStrokeWidth,
  opacity,
  valueLabelColor,
  valueLabelClassName,
  morphTransition,
  enterFrom
}) {
  return <g>
      <g opacity={opacity} style={STATIC_BAR_STYLE}>
        {barLayers({ fill, pattern, insideStroke, insideStrokeWidth }).map(
    (layer) => {
      const rx = Math.max(0, geometry.rx - layer.inset);
      if (morphTransition) {
        return <m.rect
          animate={motionRect(insetRect(geometry, layer.inset))}
          fill={layer.fill}
          initial={enterFrom ? motionRect(insetRect(enterFrom, layer.inset)) : false}
          key={layer.key}
          rx={rx}
          ry={rx}
          stroke={layer.stroke}
          strokeWidth={layer.strokeWidth}
          transition={morphTransition}
        />;
      }
      return <rect
        fill={layer.fill}
        key={layer.key}
        rx={rx}
        ry={rx}
        stroke={layer.stroke}
        strokeWidth={layer.strokeWidth}
        {...insetRect(geometry, layer.inset)}
      />;
    }
  )}
      </g>
      {geometry.valueLabel && morphTransition ? <m.text
    animate={{ attrX: geometry.labelX, attrY: geometry.labelY }}
    className={valueLabelClassName}
    dominantBaseline="middle"
    fill={valueLabelColor}
    fontSize={12}
    fontWeight={600}
    initial={false}
    opacity={opacity}
    style={STATIC_LABEL_STYLE}
    textAnchor="middle"
    transform={geometry.labelTransform}
    transition={morphTransition}
  >
          {geometry.valueLabel}
        </m.text> : null}
      {geometry.valueLabel && !morphTransition ? <text
    className={valueLabelClassName}
    dominantBaseline="middle"
    fill={valueLabelColor}
    fontSize={12}
    fontWeight={600}
    opacity={opacity}
    style={STATIC_LABEL_STYLE}
    textAnchor="middle"
    transform={geometry.labelTransform}
    x={geometry.labelX}
    y={geometry.labelY}
  >
          {geometry.valueLabel}
        </text> : null}
    </g>;
});
const BarInner = memo(function BarInner2({
  dataKey,
  yAxisId,
  baseKey,
  colorKey,
  fill = chartCssVars.linePrimary,
  stroke,
  pattern,
  insideStrokeWidth = 0,
  insideStroke,
  lineCap = "round",
  animate = true,
  animationType = "grow",
  fadedOpacity = 0.3,
  staggerDelay,
  stackGap = 0,
  groupGap = 4,
  perspective = false,
  minBarHeight = 0,
  showValue = false,
  valueLabelFormatter = valueLabelFmt,
  valueLabelColor = "white",
  valueLabelOrientation = "auto",
  valueLabelPosition = "center",
  valueLabelClassName,
  dither,
  barScale,
  bandWidth,
  barXAccessor
}) {
  const {
    data,
    innerHeight,
    innerWidth,
    isLoaded,
    lines,
    orientation,
    stacked,
    stackOffsets,
    animationDuration,
    enterTransition,
    revealEpoch = 0,
    yDomainTweenDuration
  } = useChartStable();
  const { hoveredBarIndex = null } = useChartHover();
  const reducedMotion = useReducedMotion();
  const totalAnimDuration = animationDuration || 1100;
  const staggerSpread = totalAnimDuration * 0.4;
  const calculatedStaggerDelay = staggerDelay ?? (data.length > 1 ? staggerSpread / 1e3 / data.length : 0);
  const uniqueId = useId();
  const isHorizontal = orientation === "horizontal";
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const seriesIndex = useMemo(() => {
    const idx = lines.findIndex((l) => l.dataKey === dataKey);
    return idx >= 0 ? idx : 0;
  }, [lines, dataKey]);
  const seriesConfig = lines[seriesIndex];
  const valueScale = useSettledYScale(yAxisId ?? seriesConfig?.yAxisId);
  const settledChartYScale = useSettledYScale();
  const isLegendDimmed = legendHoveredIndex !== null && legendHoveredIndex !== seriesIndex;
  const lineKeys = useMemo(() => lines.map((l) => l.dataKey), [lines]);
  const seriesCount = lines.length;
  const isLastSeries = seriesIndex === seriesCount - 1;
  const barWidth = useMemo(() => {
    if (!bandWidth || seriesCount === 0) {
      return 0;
    }
    if (stacked) {
      return bandWidth;
    }
    const effectiveGroupGap = seriesCount > 1 ? groupGap : 0;
    return (bandWidth - effectiveGroupGap * (seriesCount - 1)) / seriesCount;
  }, [bandWidth, seriesCount, stacked, groupGap]);
  const cornerRadius = useMemo(() => {
    if (perspective) {
      return 0;
    }
    if (typeof lineCap === "number") {
      return lineCap;
    }
    if (lineCap === "round" && barWidth) {
      return Math.min(barWidth / 2, 8);
    }
    return 0;
  }, [lineCap, barWidth, perspective]);
  const geometries = useMemo(() => {
    const result = [];
    const scale = isHorizontal ? settledChartYScale : valueScale;
    const zeroX = isHorizontal ? scale(0) ?? 0 : 0;
    const zeroY = isHorizontal ? 0 : scale(0) ?? innerHeight;
    const effectiveGroupGap = seriesCount > 1 ? groupGap : 0;
    const applyRounding = !stacked || stackGap > 0 || isLastSeries;
    const effectiveRx = applyRounding ? cornerRadius : 0;
    const isRange = Boolean(baseKey) && !stacked;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      const value = d[dataKey];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        continue;
      }
      const categoryValue = barXAccessor(d);
      const bandPos = barScale(categoryValue) ?? 0;
      const base = isRange && baseKey ? d[baseKey] : void 0;
      const basePos = typeof base === "number" && Number.isFinite(base) ? scale(base) ?? void 0 : void 0;
      const baseX = basePos ?? zeroX;
      const baseY = basePos ?? zeroY;
      let x = 0;
      let y = 0;
      let barHeight;
      let barW;
      if (isHorizontal) {
        const valuePos = scale(value) ?? 0;
        barW = valuePos;
        barHeight = barWidth;
        if (stacked && stackOffsets) {
          const offset = stackOffsets.get(i)?.get(dataKey) ?? 0;
          const startX = scale(offset) ?? zeroX;
          const endX = scale(offset + value) ?? zeroX;
          const { index: stackIndex, isLast } = stackSegmentPosition(
            d,
            lineKeys,
            dataKey
          );
          const trim = !isLast && stackGap > 0 ? stackGap : 0;
          barW = Math.max(0, Math.abs(endX - startX) - trim);
          x = value >= 0 ? startX + stackIndex * stackGap : startX - stackIndex * stackGap - barW;
        } else {
          x = Math.min(valuePos, baseX);
          barW = Math.abs(valuePos - baseX);
        }
        y = stacked ? bandPos : bandPos + seriesIndex * (barWidth + effectiveGroupGap);
      } else {
        const valuePos = scale(value) ?? 0;
        barHeight = Math.abs(baseY - valuePos);
        barW = barWidth;
        if (stacked && stackOffsets) {
          const offset = stackOffsets.get(i)?.get(dataKey) ?? 0;
          const offsetY = scale(offset) ?? zeroY;
          const { index: stackIndex, isLast } = stackSegmentPosition(
            d,
            lineKeys,
            dataKey
          );
          const trim = !isLast && stackGap > 0 ? stackGap : 0;
          const fullHeight = Math.abs(zeroY - valuePos);
          barHeight = Math.max(0, fullHeight - trim);
          y = value >= 0 ? offsetY - fullHeight - stackIndex * stackGap : offsetY + fullHeight + stackIndex * stackGap - barHeight;
        } else {
          y = Math.min(valuePos, baseY);
        }
        x = stacked ? bandPos : bandPos + seriesIndex * (barWidth + effectiveGroupGap);
        let isFloored = false;
        if (!(stacked || isRange) && minBarHeight > 0 && value >= 0 && barHeight < minBarHeight) {
          barHeight = minBarHeight;
          y = zeroY - minBarHeight;
          isFloored = true;
        }
        if (perspective && !isRange && value > 0 && !isFloored && (!stacked || isLastSeries)) {
          const rise = barDepthPerspectiveRise(
            barScale,
            bandWidth,
            barXAccessor,
            innerWidth,
            d,
            y,
            zeroY
          );
          const trim = Math.min(rise, Math.max(0, barHeight - 1));
          y += trim;
          barHeight -= trim;
        }
      }
      let labelX = 0;
      let labelY = 0;
      let labelTransform;
      let valueLabel;
      if (showValue) {
        const text = valueLabelFormatter(value);
        const labelLayout = getBarValueLabelLayout({
          x,
          y,
          width: barW,
          height: barHeight,
          labelWidth: text.length * 7.2,
          isHorizontal,
          orientation: valueLabelOrientation,
          position: valueLabelPosition
        });
        labelX = labelLayout.x;
        labelY = labelLayout.y;
        labelTransform = labelLayout.rotated ? `rotate(-90 ${labelLayout.x} ${labelLayout.y})` : void 0;
        valueLabel = labelLayout.fits ? text : void 0;
      }
      let growOrigin = baseY;
      if (isHorizontal) {
        if (stacked) {
          growOrigin = value < 0 ? x + barW : x;
        } else {
          growOrigin = baseX;
        }
      } else if (stacked && value < 0) {
        growOrigin = y;
      }
      const rowFill = colorKey ? d[colorKey] : void 0;
      result.push({
        // Use categoryValue as key since it's the unique identifier from data
        key: `bar-${categoryValue}`,
        index: i,
        x,
        y,
        width: barW,
        height: barHeight,
        rx: effectiveRx,
        growOrigin,
        fill: typeof rowFill === "string" && rowFill ? rowFill : void 0,
        valueLabel,
        labelX,
        labelY,
        labelTransform
      });
    }
    return result;
  }, [
    bandWidth,
    barScale,
    barWidth,
    barXAccessor,
    baseKey,
    settledChartYScale,
    colorKey,
    cornerRadius,
    data,
    dataKey,
    groupGap,
    innerHeight,
    innerWidth,
    isHorizontal,
    isLastSeries,
    lineKeys,
    minBarHeight,
    perspective,
    seriesCount,
    seriesIndex,
    showValue,
    stackGap,
    stackOffsets,
    stacked,
    valueLabelFormatter,
    valueLabelOrientation,
    valueLabelPosition,
    valueScale
  ]);
  const animating = animate && !isLoaded;
  const morphTransition = useMemo(
    () => dataMorphTransition(yDomainTweenDuration, animate && !reducedMotion),
    [animate, reducedMotion, yDomainTweenDuration]
  );
  const barKeys = useMemo(() => geometries.map((bar) => bar.key), [geometries]);
  const drawnKeys = useDrawnKeys(barKeys);
  const ditherConfig = useMemo(() => resolveDither(dither), [dither]);
  const ditherFrom = typeof dither === "object" ? dither.from : void 0;
  const ditherTo = typeof dither === "object" ? dither.to : void 0;
  const ditherIdBase = `bar-dither-${uniqueId.replace(/:/g, "")}`;
  const ditherDefs = useMemo(() => {
    if (!ditherConfig) {
      return null;
    }
    return geometries.map((bar) => {
      const rect = {
        x: bar.x,
        y: bar.y,
        width: bar.width,
        height: bar.height
      };
      const d = barDitherPath(
        { ...rect, dense: denseEdge(rect, bar.growOrigin, isHorizontal) },
        {
          cell: ditherConfig.cell,
          gap: ditherConfig.gap,
          gamma: ditherConfig.gamma,
          matrix: ditherConfig.matrix,
          from: ditherFrom,
          to: ditherTo
        }
      );
      const base = bar.fill ?? fill;
      const ink = ditherConfig.color ?? (base.startsWith("url(") ? stroke ?? chartCssVars.linePrimary : base);
      return <pattern
        data-slot="bar-dither"
        height={1}
        id={`${ditherIdBase}-${bar.index}`}
        key={bar.key}
        patternUnits="objectBoundingBox"
        width={1}
        x={0}
        y={0}
      >
          <path d={d} fill={ink} shapeRendering="crispEdges" />
        </pattern>;
    });
  }, [
    ditherConfig,
    ditherFrom,
    ditherTo,
    ditherIdBase,
    fill,
    geometries,
    isHorizontal,
    stroke
  ]);
  const barPaint = (bar) => {
    const base = bar.fill ?? fill;
    if (!ditherConfig) {
      return { fill: base, pattern };
    }
    return {
      fill: ditherTint(base, ditherConfig.tint),
      pattern: `url(#${ditherIdBase}-${bar.index})`
    };
  };
  return <g className={`bar-series-${uniqueId}`}>
      {ditherDefs}
      {geometries.map((bar) => {
    const paint = barPaint(bar);
    const isFaded = hoveredBarIndex !== null && hoveredBarIndex !== bar.index || isLegendDimmed;
    if (animating) {
      return <AnimatedBar
        animationType={animationType}
        enterTransition={enterTransition}
        fadedOpacity={fadedOpacity}
        fill={paint.fill}
        growOrigin={bar.growOrigin}
        height={bar.height}
        index={bar.index}
        insideStroke={insideStroke ?? bar.fill ?? stroke}
        insideStrokeWidth={insideStrokeWidth}
        isFaded={isFaded}
        isHorizontal={isHorizontal}
        key={bar.key}
        labelTransform={bar.labelTransform}
        labelX={bar.labelX}
        labelY={bar.labelY}
        pattern={paint.pattern}
        revealEpoch={revealEpoch}
        rx={bar.rx}
        ry={bar.rx}
        staggerDelay={calculatedStaggerDelay}
        valueLabel={bar.valueLabel}
        valueLabelClassName={valueLabelClassName}
        valueLabelColor={valueLabelColor}
        width={bar.width}
        x={bar.x}
        y={bar.y}
      />;
    }
    return <StaticBar
      enterFrom={morphTransition && drawnKeys && !drawnKeys.has(bar.key) ? collapsedBarBox(bar, isHorizontal) : void 0}
      fill={paint.fill}
      geometry={bar}
      insideStroke={insideStroke ?? bar.fill ?? stroke}
      insideStrokeWidth={insideStrokeWidth}
      key={bar.key}
      morphTransition={morphTransition}
      opacity={isFaded ? fadedOpacity : 1}
      pattern={paint.pattern}
      valueLabelClassName={valueLabelClassName}
      valueLabelColor={valueLabelColor}
    />;
  })}
    </g>;
});
function Bar(props) {
  const { barScale, bandWidth, barXAccessor } = useChartStable();
  if (!(barScale && bandWidth && barXAccessor)) {
    console.warn("Bar component must be used within a BarChart");
    return null;
  }
  return <BarInner
    {...props}
    bandWidth={bandWidth}
    barScale={barScale}
    barXAccessor={barXAccessor}
  />;
}
Bar.displayName = "Bar";
var bar_default = Bar;
export {
  Bar,
  bar_default as default
};
