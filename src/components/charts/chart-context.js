"use client";
import {
  scaleLinear
} from "d3-scale";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore
} from "react";
import { DEFAULT_Y_AXIS_ID } from "./y-axis-scales";
const chartCssVars = {
  background: "var(--chart-background)",
  foreground: "var(--chart-foreground)",
  foregroundMuted: "var(--chart-foreground-muted)",
  label: "var(--chart-label)",
  linePrimary: "var(--chart-line-primary)",
  lineSecondary: "var(--chart-line-secondary)",
  crosshair: "var(--chart-crosshair)",
  grid: "var(--chart-grid)",
  indicatorColor: "var(--chart-indicator-color)",
  indicatorSecondaryColor: "var(--chart-indicator-secondary-color)",
  markerBackground: "var(--chart-marker-background)",
  markerBorder: "var(--chart-marker-border)",
  markerForeground: "var(--chart-marker-foreground)",
  badgeBackground: "var(--chart-marker-badge-background)",
  badgeForeground: "var(--chart-marker-badge-foreground)",
  segmentBackground: "var(--chart-segment-background)",
  segmentLine: "var(--chart-segment-line)",
  brushBorder: "var(--chart-brush-border)",
  tooltipBackground: "var(--chart-tooltip-background)"
};
const defaultScatterColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)"
];
const DISCRETE_INTERACTION_LABEL_THRESHOLD = 60;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const ChartStableContext = createContext(null);
const ChartHoverContext = createContext(null);
function createSeriesYOverrides() {
  const resolvers = /* @__PURE__ */ new Map();
  const listeners = /* @__PURE__ */ new Set();
  const invalidate = () => {
    for (const listener of listeners) {
      listener();
    }
  };
  return {
    set: (dataKey, resolve) => {
      if (resolve) {
        resolvers.set(dataKey, resolve);
      } else if (resolvers.delete(dataKey)) {
        invalidate();
      }
    },
    get: (dataKey) => resolvers.get(dataKey),
    invalidate,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }
  };
}
const ChartHoverStoreContext = createContext(null);
function createChartHoverStore() {
  const seriesY = createSeriesYOverrides();
  const listeners = /* @__PURE__ */ new Set();
  let tooltipData = null;
  let selection = null;
  const emit = () => {
    snapshot = { ...snapshot, tooltipData, selection };
    for (const listener of listeners) {
      listener();
    }
  };
  const setTooltipData = (action) => {
    const next = typeof action === "function" ? action(tooltipData) : action;
    if (next === tooltipData) {
      return;
    }
    tooltipData = next;
    emit();
  };
  const setSelection = (next) => {
    if (next === selection) {
      return;
    }
    selection = next;
    emit();
  };
  let snapshot = {
    tooltipData,
    setTooltipData,
    selection,
    clearSelection: () => setSelection(null)
  };
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setTooltipData,
    setSelection,
    seriesY
  };
}
const noop = () => void 0;
function staticChartHoverStore(value) {
  return {
    getSnapshot: () => value,
    subscribe: () => noop
  };
}
function ChartHoverStoreProvider({
  children,
  store
}) {
  const hover = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
  return <ChartHoverStoreContext.Provider value={store}>
      <ChartHoverContext.Provider value={hover}>
        {children}
      </ChartHoverContext.Provider>
    </ChartHoverStoreContext.Provider>;
}
function ChartProvider({
  children,
  value
}) {
  const stable = useMemo(
    () => ({
      data: value.data,
      renderData: value.renderData,
      xScale: value.xScale,
      yScale: value.yScale,
      yScales: value.yScales,
      width: value.width,
      height: value.height,
      innerWidth: value.innerWidth,
      innerHeight: value.innerHeight,
      margin: value.margin,
      columnWidth: value.columnWidth,
      containerRef: value.containerRef,
      lines: value.lines,
      bands: value.bands,
      referenceAreas: value.referenceAreas,
      chartPhase: value.chartPhase,
      chartStatus: value.chartStatus,
      loadingLabel: value.loadingLabel,
      yDomainTweenDuration: value.yDomainTweenDuration,
      yDomainSkeletonByAxis: value.yDomainSkeletonByAxis,
      yDomainTargetByAxis: value.yDomainTargetByAxis,
      isLoaded: value.isLoaded,
      animationDuration: value.animationDuration,
      animationEasing: value.animationEasing,
      enterTransition: value.enterTransition,
      revealEpoch: value.revealEpoch,
      notifyLoadingPulseComplete: value.notifyLoadingPulseComplete,
      xAccessor: value.xAccessor,
      dateLabels: value.dateLabels,
      xDomain: value.xDomain,
      xDomainSlotCount: value.xDomainSlotCount,
      barScale: value.barScale,
      bandWidth: value.bandWidth,
      barXAccessor: value.barXAccessor,
      orientation: value.orientation,
      stacked: value.stacked,
      stackOffsets: value.stackOffsets,
      composedBarDataKeys: value.composedBarDataKeys,
      composedBarSize: value.composedBarSize,
      composedMaxBarSize: value.composedMaxBarSize,
      composedBarGap: value.composedBarGap,
      composedStacked: value.composedStacked,
      composedStackOffsets: value.composedStackOffsets,
      composedStackGap: value.composedStackGap,
      nearestPointHover: value.nearestPointHover
    }),
    [
      value.data,
      value.renderData,
      value.xScale,
      value.yScale,
      value.yScales,
      value.width,
      value.height,
      value.innerWidth,
      value.innerHeight,
      value.margin,
      value.columnWidth,
      value.containerRef,
      value.lines,
      value.bands,
      value.referenceAreas,
      value.chartPhase,
      value.chartStatus,
      value.loadingLabel,
      value.yDomainTweenDuration,
      value.yDomainSkeletonByAxis,
      value.yDomainTargetByAxis,
      value.isLoaded,
      value.animationDuration,
      value.animationEasing,
      value.enterTransition,
      value.revealEpoch,
      value.notifyLoadingPulseComplete,
      value.xAccessor,
      value.dateLabels,
      value.xDomain,
      value.xDomainSlotCount,
      value.barScale,
      value.bandWidth,
      value.barXAccessor,
      value.orientation,
      value.stacked,
      value.stackOffsets,
      value.composedBarDataKeys,
      value.composedBarSize,
      value.composedMaxBarSize,
      value.composedBarGap,
      value.composedStacked,
      value.composedStackOffsets,
      value.composedStackGap,
      value.nearestPointHover
    ]
  );
  const hover = useMemo(
    () => ({
      tooltipData: value.tooltipData,
      setTooltipData: value.setTooltipData,
      selection: value.selection,
      clearSelection: value.clearSelection,
      hoveredBarIndex: value.hoveredBarIndex,
      setHoveredBarIndex: value.setHoveredBarIndex,
      hoveredCandleIndex: value.hoveredCandleIndex,
      setHoveredCandleIndex: value.setHoveredCandleIndex
    }),
    [
      value.tooltipData,
      value.setTooltipData,
      value.selection,
      value.clearSelection,
      value.hoveredBarIndex,
      value.setHoveredBarIndex,
      value.hoveredCandleIndex,
      value.setHoveredCandleIndex
    ]
  );
  const hoverStore = useMemo(() => staticChartHoverStore(hover), [hover]);
  return <ChartStableContext.Provider value={stable}>
      <ChartHoverStoreContext.Provider value={hoverStore}>
        <ChartHoverContext.Provider value={hover}>
          {children}
        </ChartHoverContext.Provider>
      </ChartHoverStoreContext.Provider>
    </ChartStableContext.Provider>;
}
const ChartStableContextProvider = ChartStableContext.Provider;
function useChartStable() {
  const context = useContext(ChartStableContext);
  if (!context) {
    throw new Error(
      "useChartStable must be used within a ChartProvider. Make sure your component is wrapped in <LineChart>, <AreaChart>, <BarChart>, or <ComposedChart>."
    );
  }
  return context;
}
function useChartPortalContainer(containerRef) {
  const [container, setContainer] = useState(
    () => containerRef?.current ?? null
  );
  useIsomorphicLayoutEffect(() => {
    setContainer(containerRef?.current ?? null);
  }, [containerRef]);
  useEffect(() => {
    const element = containerRef?.current ?? null;
    setContainer((previous) => previous === element ? previous : element);
  }, [containerRef]);
  return container;
}
function useStableMargin(margin) {
  const { top, right, bottom, left } = margin;
  return useMemo(
    () => ({ top, right, bottom, left }),
    [top, right, bottom, left]
  );
}
function useYScale(yAxisId) {
  const { yScales, yScale } = useChartStable();
  const id = yAxisId == null || yAxisId === "" ? DEFAULT_Y_AXIS_ID : String(yAxisId);
  return yScales[id] ?? yScale;
}
function useSettledYScale(yAxisId) {
  const { yDomainTargetByAxis } = useChartStable();
  const liveScale = useYScale(yAxisId);
  const id = yAxisId == null || yAxisId === "" ? DEFAULT_Y_AXIS_ID : String(yAxisId);
  const domain = yDomainTargetByAxis?.[id] ?? yDomainTargetByAxis?.[DEFAULT_Y_AXIS_ID];
  const min = domain?.[0];
  const max = domain?.[1];
  const [rangeStart = 0, rangeEnd = 0] = liveScale.range();
  const settled = useMemo(
    () => min == null || max == null ? null : scaleLinear().domain([min, max]).range([rangeStart, rangeEnd]),
    [min, max, rangeStart, rangeEnd]
  );
  return settled ?? liveScale;
}
function useChartHover() {
  const context = useContext(ChartHoverContext);
  if (!context) {
    throw new Error(
      "useChartHover must be used within a ChartProvider. Make sure your component is wrapped in <LineChart>, <AreaChart>, <BarChart>, or <ComposedChart>."
    );
  }
  return context;
}
function useChartHoverSelector(selector) {
  const store = useContext(ChartHoverStoreContext);
  if (!store) {
    throw new Error(
      "useChartHoverSelector must be used within a ChartProvider. Make sure your component is wrapped in <LineChart>, <AreaChart>, <BarChart>, or <ComposedChart>."
    );
  }
  const getSelected = () => selector(store.getSnapshot());
  return useSyncExternalStore(store.subscribe, getSelected, getSelected);
}
function useChartHoverStore() {
  return useContext(ChartHoverStoreContext);
}
function selectTooltipData(hover) {
  return hover.tooltipData;
}
function selectIsChartHovering(hover) {
  return hover.tooltipData !== null || hover.selection?.active === true;
}
function useChart() {
  const stable = useChartStable();
  const hover = useChartHover();
  return { ...stable, ...hover };
}
function isNonSeriesChartChild(child) {
  if (typeof child.type !== "function") {
    return false;
  }
  return Boolean(
    child.type.__chartNonSeries
  );
}
var chart_context_default = ChartStableContext;
export {
  ChartHoverStoreProvider,
  ChartProvider,
  ChartStableContextProvider,
  DISCRETE_INTERACTION_LABEL_THRESHOLD,
  chartCssVars,
  createChartHoverStore,
  createSeriesYOverrides,
  chart_context_default as default,
  defaultScatterColors,
  isNonSeriesChartChild,
  selectIsChartHovering,
  selectTooltipData,
  useChart,
  useChartHover,
  useChartHoverSelector,
  useChartHoverStore,
  useChartPortalContainer,
  useChartStable,
  useSettledYScale,
  useStableMargin,
  useYScale
};
