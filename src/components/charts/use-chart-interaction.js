"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createChartHoverStore
} from "./chart-context";
import { localPoint } from "./local-point";
import { useScheduledTooltip } from "./use-scheduled-tooltip";
import { normalizeYAxisId } from "./y-axis-scales";
function resolveYPositions(d, lines, bands, yScales, yScale, at) {
  const yPositions = {};
  const place = (key, yAxisId, valueKey = key) => {
    const value = d[valueKey];
    if (typeof value === "number") {
      const axisScale = yScales[normalizeYAxisId(yAxisId)] ?? yScale;
      yPositions[key] = axisScale(value) ?? 0;
    }
  };
  for (const band of bands ?? []) {
    if (band.showInTooltip) {
      place(band.upperKey, band.yAxisId);
      place(band.lowerKey, band.yAxisId);
    }
  }
  for (const line of lines) {
    if (typeof d[line.dataKey] === "number") {
      place(line.dataKey, line.yAxisId, line.plotKey ?? line.dataKey);
      const drawnY = at.seriesY?.get(line.dataKey)?.(at.index, at.x);
      if (drawnY !== void 0) {
        yPositions[line.dataKey] = drawnY;
      }
    }
  }
  return yPositions;
}
function useChartInteraction({
  xScale,
  yScale,
  yScales,
  data,
  lines,
  bands,
  margin,
  xAccessor,
  bisectDate,
  canInteract
}) {
  const [hoverStore] = useState(createChartHoverStore);
  const { setSelection } = hoverStore;
  const { scheduleTooltip, clearTooltip, resetTooltipDedupe } = useScheduledTooltip(hoverStore.setTooltipData);
  const isDraggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const lastHoveredXRef = useRef(null);
  const resolveTooltipFromX = useCallback(
    (pixelX) => {
      const x0 = xScale.invert(pixelX);
      const index = bisectDate(data, x0, 1);
      const d0 = data[index - 1];
      const d1 = data[index];
      if (!d0) {
        return null;
      }
      let d = d0;
      let finalIndex = index - 1;
      if (d1) {
        const d0Time = xAccessor(d0).getTime();
        const d1Time = xAccessor(d1).getTime();
        if (x0.getTime() - d0Time > d1Time - x0.getTime()) {
          d = d1;
          finalIndex = index;
        }
      }
      const x = xScale(xAccessor(d)) ?? 0;
      return {
        point: d,
        index: finalIndex,
        x,
        yPositions: resolveYPositions(d, lines, bands, yScales, yScale, {
          index: finalIndex,
          x,
          seriesY: hoverStore.seriesY
        })
      };
    },
    [
      xScale,
      yScale,
      yScales,
      data,
      lines,
      bands,
      xAccessor,
      bisectDate,
      hoverStore
    ]
  );
  const resolveIndexFromX = useCallback(
    (pixelX) => {
      const x0 = xScale.invert(pixelX);
      const index = bisectDate(data, x0, 1);
      const d0 = data[index - 1];
      const d1 = data[index];
      if (!d0) {
        return 0;
      }
      if (d1) {
        const d0Time = xAccessor(d0).getTime();
        const d1Time = xAccessor(d1).getTime();
        if (x0.getTime() - d0Time > d1Time - x0.getTime()) {
          return index;
        }
      }
      return index - 1;
    },
    [xScale, data, xAccessor, bisectDate]
  );
  const getChartX = useCallback(
    (event, touchIndex = 0) => {
      let point = null;
      if ("touches" in event) {
        const touch = event.touches[touchIndex];
        if (!touch) {
          return null;
        }
        const svg = event.currentTarget.ownerSVGElement;
        if (!svg) {
          return null;
        }
        point = localPoint(svg, touch);
      } else {
        point = localPoint(event);
      }
      if (!point) {
        return null;
      }
      return point.x - margin.left;
    },
    [margin.left]
  );
  const handleMouseMove = useCallback(
    (event) => {
      const chartX = getChartX(event);
      if (chartX === null) {
        return;
      }
      if (isDraggingRef.current) {
        const startX = Math.min(dragStartXRef.current, chartX);
        const endX = Math.max(dragStartXRef.current, chartX);
        setSelection({
          startX,
          endX,
          startIndex: resolveIndexFromX(startX),
          endIndex: resolveIndexFromX(endX),
          active: true
        });
        return;
      }
      lastHoveredXRef.current = chartX;
      const tooltip = resolveTooltipFromX(chartX);
      if (tooltip) {
        scheduleTooltip(tooltip);
      }
    },
    [
      getChartX,
      resolveTooltipFromX,
      resolveIndexFromX,
      scheduleTooltip,
      setSelection
    ]
  );
  const handleMouseLeave = useCallback(() => {
    lastHoveredXRef.current = null;
    clearTooltip();
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
    }
    setSelection(null);
  }, [clearTooltip, setSelection]);
  const handleMouseDown = useCallback(
    (event) => {
      const chartX = getChartX(event);
      if (chartX === null) {
        return;
      }
      event.preventDefault();
      isDraggingRef.current = true;
      dragStartXRef.current = chartX;
      clearTooltip();
      setSelection(null);
    },
    [getChartX, clearTooltip, setSelection]
  );
  const handleMouseUp = useCallback(() => {
    if (isDraggingRef.current) {
      isDraggingRef.current = false;
    }
    setSelection(null);
  }, [setSelection]);
  const handleTouchStart = useCallback(
    (event) => {
      if (event.touches.length === 1) {
        event.preventDefault();
        const chartX = getChartX(event, 0);
        if (chartX === null) {
          return;
        }
        lastHoveredXRef.current = chartX;
        const tooltip = resolveTooltipFromX(chartX);
        if (tooltip) {
          scheduleTooltip(tooltip);
        }
      } else if (event.touches.length === 2) {
        event.preventDefault();
        resetTooltipDedupe();
        clearTooltip();
        const x0 = getChartX(event, 0);
        const x1 = getChartX(event, 1);
        if (x0 === null || x1 === null) {
          return;
        }
        const startX = Math.min(x0, x1);
        const endX = Math.max(x0, x1);
        setSelection({
          startX,
          endX,
          startIndex: resolveIndexFromX(startX),
          endIndex: resolveIndexFromX(endX),
          active: true
        });
      }
    },
    [
      getChartX,
      resolveTooltipFromX,
      resolveIndexFromX,
      scheduleTooltip,
      resetTooltipDedupe,
      clearTooltip,
      setSelection
    ]
  );
  const handleTouchMove = useCallback(
    (event) => {
      if (event.touches.length === 1) {
        event.preventDefault();
        const chartX = getChartX(event, 0);
        if (chartX === null) {
          return;
        }
        lastHoveredXRef.current = chartX;
        const tooltip = resolveTooltipFromX(chartX);
        if (tooltip) {
          scheduleTooltip(tooltip);
        }
      } else if (event.touches.length === 2) {
        event.preventDefault();
        const x0 = getChartX(event, 0);
        const x1 = getChartX(event, 1);
        if (x0 === null || x1 === null) {
          return;
        }
        const startX = Math.min(x0, x1);
        const endX = Math.max(x0, x1);
        setSelection({
          startX,
          endX,
          startIndex: resolveIndexFromX(startX),
          endIndex: resolveIndexFromX(endX),
          active: true
        });
      }
    },
    [
      getChartX,
      resolveTooltipFromX,
      resolveIndexFromX,
      scheduleTooltip,
      setSelection
    ]
  );
  const handleTouchEnd = useCallback(() => {
    clearTooltip();
    setSelection(null);
  }, [clearTooltip, setSelection]);
  const reanchor = useCallback(() => {
    if (!canInteract || lastHoveredXRef.current === null) {
      return;
    }
    const tooltip = resolveTooltipFromX(lastHoveredXRef.current);
    if (tooltip) {
      resetTooltipDedupe();
      scheduleTooltip(tooltip);
      return;
    }
    clearTooltip();
  }, [
    canInteract,
    clearTooltip,
    resetTooltipDedupe,
    resolveTooltipFromX,
    scheduleTooltip
  ]);
  useEffect(reanchor, [reanchor]);
  useEffect(
    () => hoverStore.seriesY?.subscribe(reanchor),
    [hoverStore, reanchor]
  );
  const interactionHandlers = canInteract ? {
    onMouseMove: handleMouseMove,
    onMouseLeave: handleMouseLeave,
    onMouseDown: handleMouseDown,
    onMouseUp: handleMouseUp,
    onTouchStart: handleTouchStart,
    onTouchMove: handleTouchMove,
    onTouchEnd: handleTouchEnd
  } : {};
  const interactionStyle = {
    cursor: canInteract ? "crosshair" : "default",
    touchAction: "none"
  };
  return {
    hoverStore,
    interactionHandlers,
    interactionStyle
  };
}
export {
  useChartInteraction
};
