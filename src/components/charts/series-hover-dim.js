"use client";
import { m } from "motion/react";
import { selectIsChartHovering, useChartHoverSelector } from "./chart-context";
import { useChartLegendHover } from "./chart-legend-hover";
function SeriesHoverDim({
  enabled = true,
  dimOpacity = 0.5,
  durationSec = 0.4,
  seriesIndex,
  children
}) {
  const isChartHovering = useChartHoverSelector(selectIsChartHovering);
  const { hoveredIndex: legendHoveredIndex } = useChartLegendHover();
  const isLegendDimmed = legendHoveredIndex !== null && seriesIndex !== void 0 && legendHoveredIndex !== seriesIndex;
  const opacity = enabled && (isChartHovering || isLegendDimmed) ? dimOpacity : 1;
  return <m.g
    animate={{ opacity }}
    initial={{ opacity: 1 }}
    transition={{ duration: durationSec, ease: "easeInOut" }}
  >
      {children}
    </m.g>;
}
SeriesHoverDim.displayName = "SeriesHoverDim";
var series_hover_dim_default = SeriesHoverDim;
export {
  SeriesHoverDim,
  series_hover_dim_default as default
};
