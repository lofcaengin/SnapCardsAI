const INACTIVE_SEGMENT = {
  x: 0,
  width: 0,
  isActive: false
};
function computeSegmentBounds(data, xScale, xAccessor, tooltipData, selection, span = 1) {
  if (data.length === 0) {
    return INACTIVE_SEGMENT;
  }
  if (selection?.active) {
    const x = Math.min(selection.startX, selection.endX);
    const width = Math.abs(selection.endX - selection.startX);
    return { x, width, isActive: true };
  }
  if (!tooltipData) {
    return INACTIVE_SEGMENT;
  }
  const idx = tooltipData.index;
  const reach = Math.max(1, Math.round(span));
  const startIdx = Math.max(0, idx - reach);
  const endIdx = Math.min(data.length - 1, idx + reach);
  const startPoint = data[startIdx];
  const endPoint = data[endIdx];
  if (!(startPoint && endPoint)) {
    return INACTIVE_SEGMENT;
  }
  const startX = xScale(xAccessor(startPoint)) ?? 0;
  const endX = xScale(xAccessor(endPoint)) ?? 0;
  return { x: startX, width: Math.max(0, endX - startX), isActive: true };
}
export {
  INACTIVE_SEGMENT,
  computeSegmentBounds
};
