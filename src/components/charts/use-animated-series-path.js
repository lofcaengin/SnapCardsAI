"use client";
import { curveLinear } from "d3-shape";
import { animate, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useChartHoverStore } from "./chart-context";
import { LINE_LOADING_PULSE_EASE } from "./line-loading-timing";
import {
  computeSeriesPathPoints,
  flattenSeriesPath,
  interpolateSeriesPathPoints,
  morphSeriesPolylines,
  samplePolylineY,
  seriesDataSignature,
  seriesPathFromPoints,
  seriesPathTransitionSignatureFromData
} from "./series-path-utils";
function useAnimatedSeriesPath({
  renderData,
  xAccessor,
  xScale,
  yScale,
  settledYScale = yScale,
  dataKey,
  connectNulls = true,
  curve,
  chartPhase,
  durationMs,
  innerWidth,
  enabled,
  hoverKey
}) {
  const reducedMotion = useReducedMotion();
  const seriesY = useChartHoverStore()?.seriesY;
  const [animatedPath, setAnimatedPath] = useState(
    null
  );
  const displayedRef = useRef(null);
  const animatingRef = useRef(false);
  const resolveDrawnY = useCallback((_index, x) => {
    const shown = displayedRef.current;
    if (!shown) {
      return void 0;
    }
    const solid = shown.points.some((point) => point.gap) ? shown.points.filter((point) => !point.gap) : shown.points;
    return solid.length > 0 ? samplePolylineY(solid, x) : void 0;
  }, []);
  const xScaleDomain = useMemo(() => {
    const scaleWithDomain = xScale;
    return scaleWithDomain.domain?.() ?? [/* @__PURE__ */ new Date(0), /* @__PURE__ */ new Date(0)];
  }, [xScale]);
  const targetPoints = useMemo(
    () => computeSeriesPathPoints(
      renderData,
      xAccessor,
      xScale,
      yScale,
      dataKey,
      connectNulls
    ),
    [renderData, xAccessor, xScale, yScale, dataKey, connectNulls]
  );
  const dataSignature = useMemo(
    () => seriesDataSignature(renderData, xAccessor, dataKey),
    [renderData, xAccessor, dataKey]
  );
  const transitionSignature = useMemo(
    () => seriesPathTransitionSignatureFromData(dataSignature, {
      innerWidth,
      xDomainMin: xScaleDomain[0]?.getTime?.() ?? 0,
      xDomainMax: xScaleDomain[1]?.getTime?.() ?? 0
    }),
    [dataSignature, innerWidth, xScaleDomain]
  );
  const settledYDomainKey = settledYScale.domain?.().join(",") ?? "";
  const prevTransitionSignatureRef = useRef(transitionSignature);
  const prevDataSignatureRef = useRef(dataSignature);
  const prevSettledYDomainKeyRef = useRef(settledYDomainKey);
  const latestRef = useRef({
    renderData,
    xAccessor,
    xScale,
    yScale,
    settledYScale,
    dataKey,
    connectNulls,
    curve
  });
  useLayoutEffect(() => {
    latestRef.current = {
      renderData,
      xAccessor,
      xScale,
      yScale,
      settledYScale,
      dataKey,
      connectNulls,
      curve
    };
  });
  const computeLatestTarget = (settled = false) => {
    const latest = latestRef.current;
    return computeSeriesPathPoints(
      latest.renderData,
      latest.xAccessor,
      latest.xScale,
      settled ? latest.settledYScale : latest.yScale,
      latest.dataKey,
      latest.connectNulls
    );
  };
  const shouldAnimate = enabled && !reducedMotion && chartPhase === "ready" && durationMs > 0 && renderData.length > 0;
  if (!shouldAnimate && animatedPath !== null) {
    setAnimatedPath(null);
  }
  useLayoutEffect(() => {
    const dataChanged = prevDataSignatureRef.current !== dataSignature;
    prevDataSignatureRef.current = dataSignature;
    const yDomainChanged = prevSettledYDomainKeyRef.current !== settledYDomainKey;
    prevSettledYDomainKeyRef.current = settledYDomainKey;
    if (!shouldAnimate) {
      animatingRef.current = false;
      displayedRef.current = { points: targetPoints, polyline: false };
      prevTransitionSignatureRef.current = transitionSignature;
      return;
    }
    if (prevTransitionSignatureRef.current === transitionSignature) {
      return;
    }
    prevTransitionSignatureRef.current = transitionSignature;
    const from = displayedRef.current ?? {
      points: targetPoints,
      polyline: false
    };
    if (from.points.length === 0) {
      displayedRef.current = { points: targetPoints, polyline: false };
      return;
    }
    animatingRef.current = true;
    if (hoverKey) {
      seriesY?.set(hoverKey, resolveDrawnY);
    }
    const morph = dataChanged || from.polyline;
    const fromPolyline = from.polyline ? from.points : flattenSeriesPath(from.points, curve);
    const holdForYDomain = morph && dataChanged && yDomainChanged;
    let targetPolylineCache = null;
    const settledTargetPolyline = () => {
      const latest = latestRef.current;
      const inputs = [
        latest.renderData,
        latest.xAccessor,
        latest.xScale,
        latest.settledYScale,
        latest.dataKey,
        latest.curve
      ];
      const cached = targetPolylineCache;
      if (cached && inputs.every((input, i) => input === cached.inputs[i])) {
        return cached.polyline;
      }
      const polyline = flattenSeriesPath(
        computeLatestTarget(true),
        latest.curve
      );
      targetPolylineCache = { inputs, polyline };
      return polyline;
    };
    const renderFrame = (progress) => {
      const next = morph ? {
        points: morphSeriesPolylines(
          fromPolyline,
          settledTargetPolyline(),
          progress
        ),
        polyline: true
      } : {
        points: interpolateSeriesPathPoints(
          from.points,
          computeLatestTarget(false),
          progress
        ),
        polyline: false
      };
      displayedRef.current = next;
      setAnimatedPath(next);
      seriesY?.invalidate();
    };
    renderFrame(0);
    const control = animate(0, 1, {
      delay: holdForYDomain ? durationMs / 1e3 : 0,
      duration: durationMs / 1e3,
      ease: [...LINE_LOADING_PULSE_EASE],
      onUpdate: renderFrame,
      onComplete: () => {
        animatingRef.current = false;
        displayedRef.current = {
          points: computeLatestTarget(),
          polyline: false
        };
        setAnimatedPath(null);
        if (hoverKey) {
          seriesY?.set(hoverKey, null);
        }
      }
    });
    return () => {
      control.stop();
      animatingRef.current = false;
      if (hoverKey) {
        seriesY?.set(hoverKey, null);
      }
    };
  }, [
    transitionSignature,
    dataSignature,
    shouldAnimate,
    chartPhase,
    durationMs,
    enabled,
    reducedMotion,
    renderData.length
  ]);
  useEffect(() => {
    if (!animatingRef.current) {
      displayedRef.current = { points: targetPoints, polyline: false };
    }
  }, [targetPoints]);
  const pathD = useMemo(
    () => animatedPath ? seriesPathFromPoints(
      animatedPath.points,
      animatedPath.polyline ? curveLinear : curve
    ) : seriesPathFromPoints(targetPoints, curve),
    [animatedPath, targetPoints, curve]
  );
  return {
    pathD,
    /**
     * Points drawn on the current tween frame (null at rest). Polyline frames
     * are already dense samples of the curve, so draw them with `curveLinear`.
     */
    animatedPath,
    isPathAnimating: animatedPath != null
  };
}
export {
  useAnimatedSeriesPath
};
