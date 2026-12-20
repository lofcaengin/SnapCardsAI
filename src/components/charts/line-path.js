import { area, line } from "d3-shape";
import { fastShapePath } from "./fast-path";
function linePathD(data, { x, y, defined, curve }) {
  const path = line();
  if (x) {
    path.x(x);
  }
  if (y) {
    path.y(y);
  }
  if (defined) {
    path.defined(defined);
  }
  if (curve) {
    path.curve(curve);
  }
  return fastShapePath(path, data);
}
function areaClosedD(data, { x, y, y0, yScale, defined, curve }) {
  const path = area();
  if (x) {
    path.x(x);
  }
  if (defined) {
    path.defined(defined);
  }
  if (curve) {
    path.curve(curve);
  }
  if (y0 == null) {
    const baseline = yScale?.range()[0];
    if (baseline !== void 0) {
      path.y0(baseline);
    }
  } else if (typeof y0 === "number") {
    path.y0(y0);
  } else {
    path.y0(y0);
  }
  if (y) {
    path.y1(y);
  }
  return fastShapePath(path, data);
}
function LinePath({
  d,
  fill = "transparent",
  innerRef,
  ...rest
}) {
  return <path d={d} fill={fill} ref={innerRef} strokeLinecap="round" {...rest} />;
}
export {
  LinePath,
  areaClosedD,
  linePathD
};
