import { cn } from "../../../lib/utils";
import { Pattern } from "./pattern";
function Path({
  id,
  width,
  height,
  path,
  fill = "transparent",
  stroke,
  strokeWidth,
  strokeDasharray,
  strokeLinecap = "square",
  shapeRendering = "auto",
  background,
  className
}) {
  return <Pattern height={height} id={id} width={width}>
      {!!background && <rect fill={background} height={height} width={width} />}
      <path
    className={cn("visx-pattern-path", className)}
    d={path}
    fill={fill}
    shapeRendering={shapeRendering}
    stroke={stroke}
    strokeDasharray={strokeDasharray}
    strokeLinecap={strokeLinecap}
    strokeWidth={strokeWidth}
  />
    </Pattern>;
}
export {
  Path
};
