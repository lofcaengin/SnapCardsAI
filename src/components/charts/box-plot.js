function quantileSorted(sorted, p) {
  const n = sorted.length;
  if (n === 0) {
    return Number.NaN;
  }
  const h = (n - 1) * p;
  const lo = Math.floor(h);
  const a = sorted[lo];
  const b = sorted[Math.min(lo + 1, n - 1)];
  return a + (h - lo) * (b - a);
}
function finiteSamples(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (v) => typeof v === "number" && Number.isFinite(v)
  );
}
function boxPlotStats(samples, whisker = 1.5) {
  const sorted = finiteSamples(samples).sort((a, b) => a - b);
  const n = sorted.length;
  if (n === 0) {
    return {
      boxMin: Number.NaN,
      boxQ1: Number.NaN,
      boxMedian: Number.NaN,
      boxQ3: Number.NaN,
      boxMax: Number.NaN,
      boxMean: Number.NaN,
      boxCount: 0,
      boxOutliers: []
    };
  }
  const q1 = quantileSorted(sorted, 0.25);
  const median = quantileSorted(sorted, 0.5);
  const q3 = quantileSorted(sorted, 0.75);
  const mean = sorted.reduce((sum, v) => sum + v, 0) / n;
  if (whisker === "minmax") {
    return {
      boxMin: sorted[0],
      boxQ1: q1,
      boxMedian: median,
      boxQ3: q3,
      boxMax: sorted[n - 1],
      boxMean: mean,
      boxCount: n,
      boxOutliers: []
    };
  }
  const reach = (q3 - q1) * whisker;
  const lowFence = q1 - reach;
  const highFence = q3 + reach;
  const inside = sorted.filter((v) => v >= lowFence && v <= highFence);
  return {
    // The box itself is always inside the fences, so `inside` is never empty.
    boxMin: Math.min(inside[0] ?? q1, q1),
    boxQ1: q1,
    boxMedian: median,
    boxQ3: q3,
    boxMax: Math.max(inside.at(-1) ?? q3, q3),
    boxMean: mean,
    boxCount: n,
    boxOutliers: sorted.filter((v) => v < lowFence || v > highFence)
  };
}
function boxPlotData(data, { valuesKey = "values", whisker = 1.5 } = {}) {
  return data.map(
    (item) => ({
      ...item,
      ...boxPlotStats(
        finiteSamples(item[valuesKey]),
        whisker
      )
    })
  );
}
export {
  boxPlotData,
  boxPlotStats,
  quantileSorted
};
