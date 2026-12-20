"use client";
import { BarChart } from "./bar-chart";
const EMPTY_DATA = [];
function BarChartLoading({
  margin,
  aspectRatio = "2 / 1",
  className = "",
  loadingFill
}) {
  return <BarChart
    aspectRatio={aspectRatio}
    className={className}
    data={EMPTY_DATA}
    loadingFill={loadingFill}
    margin={margin}
    status="loading"
  />;
}
var bar_chart_loading_default = BarChartLoading;
export {
  BarChartLoading,
  bar_chart_loading_default as default
};
