"use client";
import { useCallback, useSyncExternalStore } from "react";
const stores = /* @__PURE__ */ new WeakMap();
function getStore(container) {
  let store = stores.get(container);
  if (!store) {
    store = { count: 0, listeners: /* @__PURE__ */ new Set() };
    stores.set(container, store);
  }
  return store;
}
function registerDatePill(container) {
  const store = getStore(container);
  store.count += 1;
  for (const listener of store.listeners) {
    listener();
  }
  return () => {
    store.count -= 1;
    for (const listener of store.listeners) {
      listener();
    }
  };
}
const noopUnsubscribe = () => void 0;
const serverSnapshot = () => false;
function useDatePillPresent(container) {
  const subscribe = useCallback(
    (listener) => {
      if (!container) {
        return noopUnsubscribe;
      }
      const store = getStore(container);
      store.listeners.add(listener);
      return () => {
        store.listeners.delete(listener);
      };
    },
    [container]
  );
  const getSnapshot = useCallback(
    () => container ? getStore(container).count > 0 : false,
    [container]
  );
  return useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
}
export {
  registerDatePill,
  useDatePillPresent
};
