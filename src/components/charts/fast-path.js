var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
function formatCoordinate(value) {
  const scaled = Math.round(value * 1e3);
  if (!(scaled > -1e12 && scaled < 1e12)) {
    return String(scaled / 1e3);
  }
  if (scaled === 0) {
    return "0";
  }
  const negative = scaled < 0;
  const abs = negative ? -scaled : scaled;
  const whole = Math.floor(abs / 1e3);
  const fraction = abs - whole * 1e3;
  const head = negative ? `-${whole}` : `${whole}`;
  if (fraction === 0) {
    return head;
  }
  if (fraction % 100 === 0) {
    return `${head}.${fraction / 100}`;
  }
  if (fraction % 10 === 0) {
    return `${head}.${fraction < 100 ? "0" : ""}${fraction / 10}`;
  }
  let pad = "";
  if (fraction < 10) {
    pad = "00";
  } else if (fraction < 100) {
    pad = "0";
  }
  return `${head}.${pad}${fraction}`;
}
class FastPath {
  constructor() {
    __publicField(this, "d", "");
    __publicField(this, "unsupported", false);
    __publicField(this, "open", false);
  }
  moveTo(x, y) {
    this.d += `M${formatCoordinate(+x)},${formatCoordinate(+y)}`;
    this.open = true;
  }
  lineTo(x, y) {
    this.d += `L${formatCoordinate(+x)},${formatCoordinate(+y)}`;
    this.open = true;
  }
  closePath() {
    if (this.open) {
      this.d += "Z";
    }
  }
  quadraticCurveTo(x1, y1, x, y) {
    this.d += `Q${formatCoordinate(+x1)},${formatCoordinate(+y1)},${formatCoordinate(+x)},${formatCoordinate(+y)}`;
    this.open = true;
  }
  bezierCurveTo(x1, y1, x2, y2, x, y) {
    this.d += `C${formatCoordinate(+x1)},${formatCoordinate(+y1)},${formatCoordinate(+x2)},${formatCoordinate(+y2)},${formatCoordinate(+x)},${formatCoordinate(+y)}`;
    this.open = true;
  }
  arcTo() {
    this.unsupported = true;
  }
  arc() {
    this.unsupported = true;
  }
  rect() {
    this.unsupported = true;
  }
}
function fastShapePath(generator, data) {
  const context = new FastPath();
  generator.context(context);
  generator(data);
  generator.context(null);
  if (context.unsupported) {
    return (generator(data) ?? "") || "";
  }
  return context.d;
}
export {
  fastShapePath
};
