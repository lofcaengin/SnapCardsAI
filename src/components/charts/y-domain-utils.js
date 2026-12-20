import { scaleLinear } from "d3-scale";
import { Y_DOMAIN_TWEEN_SKIP_THRESHOLD } from "./chart-phase";
import { groupLinesByYAxisId, normalizeYAxisId } from "./y-axis-scales";
function applyYDomainOverride(auto, override) {
  if (!override) {
    return auto;
  }
  return typeof override === "function" ? override(auto) : override;
}
function collectNumericExtents(data, dataKeys) {
  let minValue = Number.POSITIVE_INFINITY;
  let maxValue = Number.NEGATIVE_INFINITY;
  const include = (v) => {
    if (typeof v === "number" && Number.isFinite(v)) {
      minValue = Math.min(minValue, v);
      maxValue = Math.max(maxValue, v);
    }
  };
  for (const d of data) {
    for (const key of dataKeys) {
      const value = d[key];
      if (Array.isArray(value)) {
        value.forEach(include);
      } else {
        include(value);
      }
    }
  }
  if (minValue === Number.POSITIVE_INFINITY) {
    return { minValue: 0, maxValue: 100 };
  }
  return { minValue, maxValue };
}
function resolveTimeSeriesYDomain(data, dataKeys, yScaleDomainMax) {
  if (yScaleDomainMax != null && yScaleDomainMax > 0) {
    return [0, yScaleDomainMax * 1.1];
  }
  const { minValue, maxValue } = collectNumericExtents(data, dataKeys);
  if (minValue >= 0) {
    const top = maxValue <= 0 ? 100 : maxValue * 1.1;
    return [0, top];
  }
  const padding = (maxValue - minValue) * 0.05 || 1;
  return [minValue - padding, maxValue + padding];
}
function resolveFloatingYDomain(data, dataKeys) {
  const { minValue, maxValue } = collectNumericExtents(data, dataKeys);
  const padding = (maxValue - minValue) * 0.05 || 1;
  return [minValue - padding, maxValue + padding];
}
function collectBarValueExtents(data, dataKeys, stacked) {
  if (!stacked) {
    return collectNumericExtents(data, dataKeys);
  }
  let minValue = 0;
  let maxValue = 0;
  for (const d of data) {
    let positiveTotal = 0;
    let negativeTotal = 0;
    for (const key of dataKeys) {
      const value = d[key];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        continue;
      }
      if (value >= 0) {
        positiveTotal += value;
      } else {
        negativeTotal += value;
      }
    }
    minValue = Math.min(minValue, negativeTotal);
    maxValue = Math.max(maxValue, positiveTotal);
  }
  return { minValue, maxValue };
}
function computeDivergingStackOffsets(data, dataKeys) {
  const offsets = /* @__PURE__ */ new Map();
  for (let i = 0; i < data.length; i++) {
    const row = data[i];
    if (!row) {
      continue;
    }
    const pointOffsets = /* @__PURE__ */ new Map();
    let positiveTotal = 0;
    let negativeTotal = 0;
    for (const key of dataKeys) {
      const value = row[key];
      if (typeof value === "number" && Number.isFinite(value)) {
        if (value < 0) {
          pointOffsets.set(key, negativeTotal);
          negativeTotal += value;
        } else {
          pointOffsets.set(key, positiveTotal);
          positiveTotal += value;
        }
      } else {
        pointOffsets.set(key, 0);
      }
    }
    offsets.set(i, pointOffsets);
  }
  return offsets;
}
function stackSegmentPosition(row, dataKeys, dataKey) {
  const isNegative = (value) => typeof value === "number" && value < 0;
  const negative = isNegative(row[dataKey]);
  let index = 0;
  let seen = false;
  for (const key of dataKeys) {
    if (key === dataKey) {
      seen = true;
      continue;
    }
    if (isNegative(row[key]) !== negative) {
      continue;
    }
    if (seen) {
      return { index, isLast: false };
    }
    index++;
  }
  return { index, isLast: true };
}
function resolveBarValueDomain({
  minValue,
  maxValue
}) {
  if (minValue >= 0) {
    return [0, (maxValue > 0 ? maxValue : 100) * 1.1];
  }
  const padding = (maxValue - minValue) * 0.05 || 1;
  return [Math.min(0, minValue - padding), Math.max(0, maxValue + padding)];
}
function resolveComposedBarValueDomain(data, barKeys, otherKeys, stacked) {
  const bars = collectBarValueExtents(data, barKeys, stacked);
  const others = otherKeys.length > 0 ? collectNumericExtents(data, otherKeys) : bars;
  const minValue = Math.min(0, bars.minValue, others.minValue);
  const maxValue = Math.max(0, bars.maxValue, others.maxValue);
  if (minValue >= 0) {
    return [0, maxValue <= 0 ? 100 : maxValue * 1.1];
  }
  const padding = (maxValue - minValue) * 0.05 || 1;
  return [minValue - padding, maxValue + padding];
}
function niceYDomain(domain) {
  const scale = scaleLinear().domain(domain).nice().range([0, 1]);
  const niceDomain = scale.domain();
  return [niceDomain[0] ?? domain[0], niceDomain[1] ?? domain[1]];
}
function shouldTweenYDomain(from, to) {
  const span = Math.max(
    Math.abs(to[1] - to[0]),
    Math.abs(from[1] - from[0]),
    1
  );
  const deltaMin = Math.abs(to[0] - from[0]) / span;
  const deltaMax = Math.abs(to[1] - from[1]) / span;
  return deltaMin >= Y_DOMAIN_TWEEN_SKIP_THRESHOLD || deltaMax >= Y_DOMAIN_TWEEN_SKIP_THRESHOLD;
}
function isLoadingChromePhase(phase) {
  return phase === "loading" || phase === "revealingLoading";
}
function isLoadingGridChromePhase(phase) {
  return phase === "loading" || phase === "exiting" || phase === "gridTweenLoading";
}
function isYDomainTweenPhase(phase) {
  return phase === "gridTweenLoading" || phase === "gridTweenReady";
}
function isReferenceAreaVisiblePhase(phase) {
  return phase === "ready" || phase === "revealing" || phase === "gridTweenReady";
}
function resolveAnimatedYDestinationDomains(chartPhase, skeletonByAxis, targetByAxis) {
  switch (chartPhase) {
    case "loading":
    case "exiting":
    case "gridTweenLoading":
      return skeletonByAxis;
    case "exitingReady":
    case "gridTweenReady":
    case "revealing":
    case "ready":
      return targetByAxis;
    default:
      return targetByAxis;
  }
}
function computeYDomainsByAxis({
  lines,
  resolveDomain,
  extraKeysByAxis
}) {
  const keysByAxis = /* @__PURE__ */ new Map();
  for (const [axisId, axisLines] of groupLinesByYAxisId(lines)) {
    keysByAxis.set(
      normalizeYAxisId(axisId),
      axisLines.map((line) => line.plotKey ?? line.dataKey)
    );
  }
  for (const [axisId, extraKeys] of Object.entries(extraKeysByAxis ?? {})) {
    const id = normalizeYAxisId(axisId);
    const keys = keysByAxis.get(id) ?? [];
    keysByAxis.set(id, [
      ...keys,
      ...extraKeys.filter((key) => !keys.includes(key))
    ]);
  }
  const domains = {};
  for (const [axisId, dataKeys] of keysByAxis) {
    domains[axisId] = niceYDomain(resolveDomain(dataKeys, axisId));
  }
  if (!domains.left) {
    domains.left = niceYDomain([0, 100]);
  }
  return domains;
}
function mergeYDomainRecords(...records) {
  const merged = {};
  for (const record of records) {
    for (const [axisId, domain] of Object.entries(record)) {
      merged[normalizeYAxisId(axisId)] = domain;
    }
  }
  return merged;
}
function domainsEqual(left, right) {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);
  if (leftKeys.length !== rightKeys.length) {
    return false;
  }
  for (const axisId of leftKeys) {
    const from = left[axisId];
    const to = right[axisId];
    if (!(from && to) || from[0] !== to[0] || from[1] !== to[1]) {
      return false;
    }
  }
  return true;
}
export {
  applyYDomainOverride,
  collectBarValueExtents,
  collectNumericExtents,
  computeDivergingStackOffsets,
  computeYDomainsByAxis,
  domainsEqual,
  isLoadingChromePhase,
  isLoadingGridChromePhase,
  isReferenceAreaVisiblePhase,
  isYDomainTweenPhase,
  mergeYDomainRecords,
  niceYDomain,
  resolveAnimatedYDestinationDomains,
  resolveBarValueDomain,
  resolveComposedBarValueDomain,
  resolveFloatingYDomain,
  resolveTimeSeriesYDomain,
  shouldTweenYDomain,
  stackSegmentPosition
};
