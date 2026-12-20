const WATERFALL_COLORS = {
  increase: "var(--chart-positive, var(--color-emerald-500))",
  decrease: "var(--chart-negative, var(--color-red-500))",
  total: "var(--chart-line-primary)"
};
function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : void 0;
}
function waterfallData(data, {
  valueKey = "value",
  totalKey = "total",
  colors: colorsProp
} = {}) {
  const colors = { ...WATERFALL_COLORS, ...colorsProp };
  let running = 0;
  return data.map((item) => {
    const row = item;
    const value = finiteNumber(row[valueKey]);
    let start;
    let kind;
    if (row[totalKey]) {
      if (value !== void 0) {
        running = value;
      }
      start = 0;
      kind = "total";
    } else {
      start = running;
      running += value ?? 0;
      kind = (value ?? 0) < 0 ? "decrease" : "increase";
    }
    return {
      ...item,
      waterfallStart: start,
      waterfallEnd: running,
      waterfallKind: kind,
      waterfallColor: colors[kind]
    };
  });
}
export {
  WATERFALL_COLORS,
  waterfallData
};
