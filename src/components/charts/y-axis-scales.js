import { scaleLinear } from "d3-scale";
const DEFAULT_Y_AXIS_ID = "left";
function normalizeYAxisId(id) {
  if (id == null || id === "") {
    return DEFAULT_Y_AXIS_ID;
  }
  return String(id);
}
function groupLinesByYAxisId(lines) {
  const groups = /* @__PURE__ */ new Map();
  for (const line of lines) {
    const axisId = normalizeYAxisId(line.yAxisId);
    const bucket = groups.get(axisId) ?? [];
    bucket.push(line);
    groups.set(axisId, bucket);
  }
  return groups;
}
function getPrimaryYScale(yScales, fallback) {
  const primary = yScales[DEFAULT_Y_AXIS_ID];
  if (primary) {
    return primary;
  }
  const first = Object.values(yScales)[0];
  return first ?? fallback;
}
function buildYScalesForLines({
  lines,
  innerHeight,
  resolveDomain
}) {
  const groups = groupLinesByYAxisId(lines);
  const scales = {};
  for (const [axisId, axisLines] of groups) {
    const dataKeys = axisLines.map((line) => line.dataKey);
    const domain = resolveDomain(dataKeys);
    scales[axisId] = scaleLinear().domain(domain).nice().range([innerHeight, 0]);
  }
  if (!scales[DEFAULT_Y_AXIS_ID]) {
    scales[DEFAULT_Y_AXIS_ID] = scaleLinear().domain([0, 100]).nice().range([innerHeight, 0]);
  }
  return scales;
}
function buildYScalesFromDomains({
  lines,
  innerHeight,
  domainsByAxis
}) {
  const groups = groupLinesByYAxisId(lines);
  const scales = {};
  for (const [axisId] of groups) {
    const domain = domainsByAxis[axisId] ?? domainsByAxis[DEFAULT_Y_AXIS_ID] ?? [0, 100];
    scales[axisId] = scaleLinear().domain(domain).range([innerHeight, 0]);
  }
  if (!scales[DEFAULT_Y_AXIS_ID]) {
    scales[DEFAULT_Y_AXIS_ID] = scaleLinear().domain(domainsByAxis[DEFAULT_Y_AXIS_ID] ?? [0, 100]).range([innerHeight, 0]);
  }
  return scales;
}
function wrapSingleYScale(yScale) {
  return { [DEFAULT_Y_AXIS_ID]: yScale };
}
export {
  DEFAULT_Y_AXIS_ID,
  buildYScalesForLines,
  buildYScalesFromDomains,
  getPrimaryYScale,
  groupLinesByYAxisId,
  normalizeYAxisId,
  wrapSingleYScale
};
