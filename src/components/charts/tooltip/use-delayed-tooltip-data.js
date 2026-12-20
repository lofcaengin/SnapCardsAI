"use client";
import { useEffect, useState } from "react";
const TOOLTIP_HIDE_DELAY_MS = 120;
function useDelayedTooltipData(tooltipData, showDelay = 0, hideDelay = TOOLTIP_HIDE_DELAY_MS) {
  const [displayData, setDisplayData] = useState(null);
  const [prevTooltipData, setPrevTooltipData] = useState(null);
  const isShowing = displayData !== null;
  if (prevTooltipData !== tooltipData) {
    setPrevTooltipData(tooltipData);
    if (tooltipData) {
      if (isShowing || showDelay === 0) {
        setDisplayData(tooltipData);
      }
    } else if (hideDelay === 0) {
      setDisplayData(null);
    }
  }
  useEffect(() => {
    if (tooltipData) {
      if (displayData === tooltipData) {
        return;
      }
      const showTimer = setTimeout(() => {
        setDisplayData(tooltipData);
      }, showDelay);
      return () => clearTimeout(showTimer);
    }
    if (displayData === null) {
      return;
    }
    const hideTimer = setTimeout(() => {
      setDisplayData(null);
    }, hideDelay);
    return () => clearTimeout(hideTimer);
  }, [tooltipData, displayData, showDelay, hideDelay]);
  return displayData;
}
export {
  TOOLTIP_HIDE_DELAY_MS,
  useDelayedTooltipData
};
