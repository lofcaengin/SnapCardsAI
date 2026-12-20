import {
  Children,
  isValidElement,
  useMemo
} from "react";
import { normalizeYAxisId } from "./y-axis-scales";
function getChildComponentName(child) {
  const childType = child.type;
  return typeof child.type === "function" ? childType.displayName || childType.name || "" : "";
}
function isReferenceAreaElement(child) {
  return getChildComponentName(child) === "ReferenceArea";
}
function extractReferenceAreaConfigs(children) {
  const configs = [];
  const visit = (node) => {
    Children.forEach(node, (child) => {
      if (!isValidElement(child)) {
        return;
      }
      if (isReferenceAreaElement(child)) {
        const props = child.props;
        if (props) {
          configs.push({
            yAxisId: normalizeYAxisId(props.yAxisId),
            y1: props.y1,
            y2: props.y2,
            axisLabelColor: props.axisLabelColor
          });
        }
        return;
      }
      const childProps = child.props;
      if (childProps?.children) {
        visit(childProps.children);
      }
    });
  };
  visit(children);
  return configs;
}
function referenceAreaConfigsSignature(configs) {
  return JSON.stringify(
    configs,
    (_key, value) => typeof value === "number" && !Number.isFinite(value) ? String(value) : value
  );
}
function parseReferenceAreaConfigsSignature(signature) {
  return JSON.parse(
    signature,
    (key, value) => (key === "y1" || key === "y2") && typeof value === "string" ? Number(value) : value
  );
}
function useReferenceAreaConfigs(children) {
  const signature = useMemo(
    () => referenceAreaConfigsSignature(extractReferenceAreaConfigs(children)),
    [children]
  );
  return useMemo(
    () => parseReferenceAreaConfigsSignature(signature),
    [signature]
  );
}
export {
  extractReferenceAreaConfigs,
  parseReferenceAreaConfigsSignature,
  referenceAreaConfigsSignature,
  useReferenceAreaConfigs
};
