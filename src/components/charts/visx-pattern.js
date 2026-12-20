"use client";
import {
  PatternCircles as VisxPatternCircles,
  PatternHexagons as VisxPatternHexagons,
  PatternLines as VisxPatternLines,
  PatternWaves as VisxPatternWaves
} from "./patterns/index";
function PatternLines(props) {
  return <VisxPatternLines {...props} />;
}
PatternLines.displayName = "PatternLines";
function PatternCircles(props) {
  return <VisxPatternCircles {...props} />;
}
PatternCircles.displayName = "PatternCircles";
function PatternWaves(props) {
  return <VisxPatternWaves {...props} />;
}
PatternWaves.displayName = "PatternWaves";
function PatternHexagons(props) {
  return <VisxPatternHexagons {...props} />;
}
PatternHexagons.displayName = "PatternHexagons";
export {
  PatternCircles,
  PatternHexagons,
  PatternLines,
  PatternWaves
};
