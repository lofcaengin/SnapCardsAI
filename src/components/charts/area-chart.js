"use client";
import { domAnimation, LazyMotion } from "motion/react";
import {
  Children,
  isValidElement,
  useCallback,
  useMemo,
  useRef,
  useState
} from "react";
import { cn } from "../../lib/utils";
import { Area } from "./area";
import {
  areaStackKeys,
  stackAreaData
} from "./area-stack";
import { AreaValueLabels } from "./area-value-labels";
import {
  isNonSeriesChartChild,
  useStableMargin
} from "./chart-context";
import { ChartLoadingLabel } from "./chart-loading-label";
import { ParentSize } from "./chart-parent-size";
import {
  DEFAULT_CHART_STATUS,
  DEFAULT_Y_DOMAIN_TWEEN_MS,
  resolveRestingChartPhase
} from "./chart-phase";
import { PatternArea } from "./pattern-area";
import {
  TimeSeriesChartInner,
  timeSeriesChartHasRoom
} from "./time-series-chart-shell";
import { normalizeYAxisId } from "./y-axis-scales";
import { Area as Area2 } from "./area";
const DEFAULT_MARGIN = { top: 40, right: 40, bottom: 40, left: 40 };
function withStackKeys(areas, stacked) {
  if (!stacked) {
    return areas;
  }
  return areas.map((area) => {
    const keys = areaStackKeys(area.dataKey);
    return { ...area, plotKey: keys.top, baseKey: keys.base };
  });
}
const EXPAND_Y_DOMAIN = [0, 1];
function extractAreaConfigs(children) {
  const configs = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) {
      return;
    }
    const childType = child.type;
    const componentName = typeof child.type === "function" ? childType.displayName || childType.name || "" : "";
    const props = child.props;
    const isPatternArea = componentName === "PatternArea" || child.type === PatternArea;
    const isSeriesOverlay = componentName === "TrendLine" || componentName === "LineSeriesTerminalMarker" || componentName === "LineBackdrop" || isNonSeriesChartChild(child);
    const isAreaComponent = componentName === "Area" || child.type === Area || props && typeof props.dataKey === "string" && props.dataKey.length > 0 && !isPatternArea && !isSeriesOverlay;
    if (isAreaComponent && props?.dataKey) {
      configs.push({
        ...props,
        dataKey: props.dataKey,
        stroke: props.stroke || props.fill || "var(--chart-line-primary)",
        strokeWidth: props.strokeWidth || 2,
        yAxisId: props.yAxisId
      });
    }
  });
  return configs;
}
function AreaChart({
  data,
  xDataKey = "date",
  margin: marginProp,
  animationDuration = 1100,
  animationEasing,
  enterTransition,
  revealSignature,
  aspectRatio = "2 / 1",
  className = "",
  status = DEFAULT_CHART_STATUS,
  loadingLabel,
  yDomainTweenDuration = DEFAULT_Y_DOMAIN_TWEEN_MS,
  yDomainTween = true,
  xDomain,
  xDomainSlotCount,
  tweenYDomainOnXDomainChange = false,
  style,
  stacked = false,
  stackOffset = "none",
  onPhaseChange,
  children
}) {
  const containerRef = useRef(null);
  const margin = useStableMargin({ ...DEFAULT_MARGIN, ...marginProp });
  const areas = useMemo(
    () => withStackKeys(extractAreaConfigs(children), stacked),
    [children, stacked]
  );
  const linesSignature = useMemo(
    () => JSON.stringify(
      areas.map(
        ({ dataKey, stroke, strokeWidth, yAxisId, plotKey, baseKey }) => ({
          dataKey,
          stroke,
          strokeWidth,
          yAxisId,
          plotKey,
          baseKey
        })
      )
    ),
    [areas]
  );
  const lines = useMemo(
    () => JSON.parse(linesSignature),
    [linesSignature]
  );
  const chartData = useMemo(
    () => stacked ? stackAreaData(data, lines, stackOffset) : data,
    [data, lines, stackOffset, stacked]
  );
  const yDomainOverrides = useMemo(() => {
    if (!stacked || stackOffset !== "expand") {
      return void 0;
    }
    const overrides = {};
    for (const line of lines) {
      overrides[normalizeYAxisId(line.yAxisId)] = EXPAND_Y_DOMAIN;
    }
    return overrides;
  }, [lines, stackOffset, stacked]);
  const [chartPhase, setChartPhase] = useState(
    () => resolveRestingChartPhase(status)
  );
  const handlePhaseChange = useCallback(
    (phase) => {
      setChartPhase(phase);
      onPhaseChange?.(phase);
    },
    [onPhaseChange]
  );
  const showLoadingLabel = Boolean(
    loadingLabel?.trim() && (chartPhase === "loading" || chartPhase === "exiting" || chartPhase === "gridTweenReady" || chartPhase === "revealingLoading")
  );
  return <LazyMotion features={domAnimation}>
      <div
    className={cn("relative w-full", className)}
    ref={containerRef}
    style={{ aspectRatio, touchAction: "none", ...style }}
  >
        <ParentSize debounceTime={10}>
          {({ width, height }) => timeSeriesChartHasRoom(width, height) ? <TimeSeriesChartInner
    animationDuration={animationDuration}
    animationEasing={animationEasing}
    chartStatus={status}
    clipPathId="chart-area-grow-clip"
    containerRef={containerRef}
    data={chartData}
    enterTransition={enterTransition}
    height={height}
    lines={lines}
    loadingLabel={loadingLabel}
    margin={margin}
    onPhaseChange={handlePhaseChange}
    revealSignature={revealSignature}
    tweenYDomainOnXDomainChange={tweenYDomainOnXDomainChange}
    width={width}
    xDataKey={xDataKey}
    xDomain={xDomain}
    xDomainSlotCount={xDomainSlotCount}
    yDomainOverrides={yDomainOverrides}
    yDomainTween={yDomainTween}
    yDomainTweenDuration={yDomainTweenDuration}
  >
                {children}
                {
    /* Resolve labels together, above all fills and outside their edge masks. */
  }
                <AreaValueLabels series={areas} />
              </TimeSeriesChartInner> : null}
        </ParentSize>
        {showLoadingLabel ? <ChartLoadingLabel
    exiting={chartPhase !== "loading"}
    text={loadingLabel}
  /> : null}
      </div>
    </LazyMotion>;
}
var area_chart_default = AreaChart;
export {
  Area2 as Area,
  AreaChart,
  area_chart_default as default
};
