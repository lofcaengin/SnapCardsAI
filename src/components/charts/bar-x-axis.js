"use client";
import { m } from "motion/react";
import { memo, useMemo } from "react";
import { createPortal } from "react-dom";
import { cn } from "../../lib/utils";
import {
  useChart,
  useChartPortalContainer,
  useChartStable,
  useYScale
} from "./chart-context";
import {
  resolveResponsiveChartLabelCount
} from "./responsive-chart-label-count";
function formatValueLabel(value, formatLargeNumbers, formatValue) {
  if (formatValue) {
    return formatValue(value);
  }
  if (formatLargeNumbers && value >= 1e3) {
    return `${Number((value / 1e3).toFixed(1))}k`;
  }
  return String(value);
}
function BarXAxisLabel({
  label,
  x,
  crosshairX,
  isHovering,
  tickerHalfWidth
}) {
  const fadeBuffer = 20;
  const fadeRadius = tickerHalfWidth + fadeBuffer;
  let opacity = 1;
  if (isHovering && crosshairX !== null) {
    const distance = Math.abs(x - crosshairX);
    if (distance < tickerHalfWidth) {
      opacity = 0;
    } else if (distance < fadeRadius) {
      opacity = (distance - tickerHalfWidth) / fadeBuffer;
    }
  }
  return <div
    className="absolute"
    style={{
      left: x,
      bottom: 12,
      width: 0,
      display: "flex",
      justifyContent: "center"
    }}
  >
      <m.span
    animate={{ opacity }}
    className={cn("whitespace-nowrap text-chart-label text-xs")}
    initial={{ opacity: 1 }}
    transition={{ duration: 0.4, ease: "easeInOut" }}
  >
        {label}
      </m.span>
    </div>;
}
function BarXAxis(props) {
  const { containerRef, barScale } = useChartStable();
  const container = useChartPortalContainer(containerRef);
  if (!container) {
    return null;
  }
  if (!barScale) {
    return null;
  }
  return <BarXAxisInner {...props} container={container} />;
}
const BarXAxisInner = memo(function BarXAxisInner2({
  tickerHalfWidth = 50,
  showAllLabels = false,
  maxLabels = 12,
  numTicks = 5,
  formatLargeNumbers = true,
  formatValue,
  container
}) {
  const {
    margin,
    tooltipData,
    barScale,
    bandWidth,
    barXAccessor,
    data,
    width,
    orientation
  } = useChart();
  const isHorizontal = orientation === "horizontal";
  const valueScale = useYScale();
  const resolvedMaxLabels = useMemo(
    () => resolveResponsiveChartLabelCount(maxLabels, width, 12),
    [maxLabels, width]
  );
  const labelsToShow = useMemo(() => {
    if (isHorizontal) {
      return valueScale.ticks(numTicks).map((value) => ({
        label: formatValueLabel(value, formatLargeNumbers, formatValue),
        x: valueScale(value) + margin.left
      }));
    }
    if (!(barScale && bandWidth && barXAccessor)) {
      return [];
    }
    const allLabels = data.map((d) => {
      const label = barXAccessor(d);
      const bandX = barScale(label) ?? 0;
      const x = bandX + bandWidth / 2 + margin.left;
      return { label, x };
    });
    if (showAllLabels || allLabels.length <= resolvedMaxLabels) {
      return allLabels;
    }
    const step = Math.ceil(allLabels.length / Math.max(1, resolvedMaxLabels));
    return allLabels.filter((_, i) => i % step === 0);
  }, [
    barScale,
    bandWidth,
    barXAccessor,
    data,
    margin.left,
    showAllLabels,
    resolvedMaxLabels,
    isHorizontal,
    valueScale,
    numTicks,
    formatLargeNumbers,
    formatValue
  ]);
  const isHovering = !isHorizontal && tooltipData !== null;
  const crosshairX = tooltipData ? tooltipData.x + margin.left : null;
  return createPortal(
    <div className="pointer-events-none absolute inset-0">
      {labelsToShow.map((item) => <BarXAxisLabel
      crosshairX={crosshairX}
      isHovering={isHovering}
      key={`${item.label}-${item.x}`}
      label={item.label}
      tickerHalfWidth={tickerHalfWidth}
      x={item.x}
    />)}
    </div>,
    container
  );
});
BarXAxis.displayName = "BarXAxis";
var bar_x_axis_default = BarXAxis;
export {
  BarXAxis,
  bar_x_axis_default as default
};
