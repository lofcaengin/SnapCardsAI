import { normalizeYAxisId } from "./y-axis-scales";
const STACK_KEY_PREFIX = "__bklitStack";
function areaStackKeys(dataKey) {
  return {
    top: `${STACK_KEY_PREFIX}Top:${dataKey}`,
    base: `${STACK_KEY_PREFIX}Base:${dataKey}`
  };
}
function finiteOrZero(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
function stackRow(row, next, group, offset) {
  let scale = 1;
  if (offset === "expand") {
    let total = 0;
    for (const { dataKey } of group) {
      total += Math.abs(finiteOrZero(row[dataKey]));
    }
    scale = total > 0 ? 1 / total : 0;
  }
  let positive = 0;
  let negative = 0;
  for (const { dataKey } of group) {
    const value = finiteOrZero(row[dataKey]) * scale;
    const keys = areaStackKeys(dataKey);
    if (value < 0) {
      next[keys.base] = negative;
      negative += value;
      next[keys.top] = negative;
    } else {
      next[keys.base] = positive;
      positive += value;
      next[keys.top] = positive;
    }
  }
}
function stackAreaData(data, series, offset = "none") {
  if (series.length === 0) {
    return data;
  }
  const groups = /* @__PURE__ */ new Map();
  for (const item of series) {
    const axis = normalizeYAxisId(item.yAxisId);
    groups.set(axis, [...groups.get(axis) ?? [], item]);
  }
  return data.map((row) => {
    const next = { ...row };
    for (const group of groups.values()) {
      stackRow(row, next, group, offset);
    }
    return next;
  });
}
export {
  areaStackKeys,
  stackAreaData
};
