function bayerMatrix(n) {
  let m = [
    [0, 2],
    [3, 1]
  ];
  while (m.length < n) {
    const size = m.length;
    const next = Array.from(
      { length: size * 2 },
      () => new Array(size * 2).fill(0)
    );
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = (m[y]?.[x] ?? 0) * 4;
        const top = next[y];
        const bottom = next[y + size];
        if (top && bottom) {
          top[x] = v;
          top[x + size] = v + 2;
          bottom[x] = v + 3;
          bottom[x + size] = v + 1;
        }
      }
    }
    m = next;
  }
  const count = n * n;
  return m.map((row) => row.map((v) => (v + 0.5) / count));
}
const MATRICES = {
  4: bayerMatrix(4),
  8: bayerMatrix(8)
};
function ditherThreshold(col, row, matrix = 8) {
  const m = MATRICES[matrix];
  const r = (row % matrix + matrix) % matrix;
  const c = (col % matrix + matrix) % matrix;
  return m[r]?.[c] ?? 0.5;
}
function shapeDensity(t, gamma = 1) {
  const clamped = Math.min(1, Math.max(0, t));
  return gamma === 1 ? clamped : clamped ** gamma;
}
function rampDensity(t, from, to, gamma = 1) {
  const clamped = Math.min(1, Math.max(0, t));
  return shapeDensity(from + (to - from) * clamped, gamma);
}
function cellPath(x, y, size, height = size) {
  return `M${x} ${y}h${size}v${height}h${-size}z`;
}
function ditherFieldPath({
  x,
  y,
  width,
  height,
  cell,
  gap = 0,
  matrix = 8,
  density
}) {
  if (cell <= 0 || width <= 0 || height <= 0) {
    return "";
  }
  const size = Math.max(0.5, cell - gap);
  const col0 = Math.floor(x / cell);
  const col1 = Math.ceil((x + width) / cell);
  const row0 = Math.floor(y / cell);
  const row1 = Math.ceil((y + height) / cell);
  const parts = [];
  for (let row = row0; row < row1; row++) {
    const py = row * cell;
    for (let col = col0; col < col1; col++) {
      const px = col * cell;
      const d = density(px + cell / 2, py + cell / 2);
      if (d > 0 && d > ditherThreshold(col, row, matrix)) {
        parts.push(cellPath(px, py, size));
      }
    }
  }
  return parts.join("");
}
const TAU = Math.PI * 2;
function d3Angle(x, y) {
  const a = Math.atan2(x, -y);
  return a < 0 ? a + TAU : a;
}
function arcProgress(a, start, span) {
  if (span <= 0) {
    return 0;
  }
  const t = ((a - start) % TAU + TAU) % TAU;
  return t / span;
}
function resolveDither(dither) {
  if (!dither) {
    return null;
  }
  const o = dither === true ? {} : dither;
  return {
    cell: Math.max(1, o.cell ?? 3),
    gap: Math.max(0, o.gap ?? 0),
    gamma: o.gamma ?? 1,
    matrix: o.matrix ?? 8,
    tint: Math.min(1, Math.max(0, o.tint ?? 0.1)),
    color: o.color
  };
}
function areaDitherPath(points, options) {
  const {
    width,
    cell,
    gap = 0,
    gamma = 1,
    matrix = 8,
    relative = 0.35
  } = options;
  if (points.length < 2 || width <= 0 || cell <= 0) {
    return "";
  }
  const size = Math.max(0.5, cell - gap);
  let top = Number.POSITIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const p of points) {
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y0);
  }
  const span = Math.max(1, bottom - top);
  const parts = [];
  let seg = 0;
  const cols = Math.ceil(width / cell);
  for (let col = 0; col < cols; col++) {
    const x0 = col * cell;
    const cx = x0 + cell / 2;
    while (seg < points.length - 2 && (points[seg + 1]?.x ?? 0) < cx) {
      seg++;
    }
    const a = points[seg];
    const b = points[seg + 1];
    if (!(a && b) || cx < a.x - cell || cx > b.x + cell) {
      continue;
    }
    const t = b.x === a.x ? 0 : Math.min(1, Math.max(0, (cx - a.x) / (b.x - a.x)));
    const curveY = a.y + (b.y - a.y) * t;
    const baseY = a.y0 + (b.y0 - a.y0) * t;
    const depth = Math.max(1, baseY - curveY);
    const rowStart = Math.floor(curveY / cell) - 1;
    const rowEnd = Math.ceil(baseY / cell);
    for (let row = rowStart; row <= rowEnd; row++) {
      const cy = row * cell + cell / 2;
      const height = Math.max(0, baseY - cy);
      const byHeight = (bottom - cy) / span;
      const byCurve = Math.min(1, height / depth);
      const raw = byHeight + (byCurve - byHeight) * relative;
      const density = shapeDensity(raw, gamma);
      if (density > 0 && density > ditherThreshold(col, row, matrix)) {
        parts.push(cellPath(x0, row * cell, size));
      }
    }
  }
  return parts.join("");
}
function barDitherPath(bar, options) {
  const { cell, gap = 0, gamma = 1, matrix = 8, from = 1, to = 0 } = options;
  const { width, height, dense } = bar;
  if (width <= 0 || height <= 0 || cell <= 0) {
    return "";
  }
  const vertical = dense === "top" || dense === "bottom";
  const length = vertical ? height : width;
  return ditherFieldPath({
    x: 0,
    y: 0,
    width,
    height,
    cell,
    gap,
    matrix,
    density: (cx, cy) => {
      let along = vertical ? cy : cx;
      if (dense === "bottom" || dense === "right") {
        along = length - along;
      }
      return rampDensity(along / length, from, to, gamma);
    }
  });
}
export {
  arcProgress,
  areaDitherPath,
  barDitherPath,
  bayerMatrix,
  cellPath,
  d3Angle,
  ditherFieldPath,
  ditherThreshold,
  rampDensity,
  resolveDither,
  shapeDensity
};
