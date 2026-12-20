"use client";
import { useEffect, useRef } from "react";
function useDrawnKeys(keys) {
  const drawnRef = useRef(null);
  useEffect(() => {
    drawnRef.current = new Set(keys);
  }, [keys]);
  return drawnRef.current;
}
export {
  useDrawnKeys
};
