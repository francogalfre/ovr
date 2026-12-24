import type {
  ArrowDrawing,
  BoxDrawing,
  FigureDrawing,
  LabelDrawing,
  RingDrawing,
} from "@ovr/contracts/overlay/drawing";

import type { DrawingPalette, DrawingSurface } from "@ovr/drawing/overlay/schema";

const FAKE_PATH_DATA = new WeakMap<Path2D, string>();

export type RecordedStroke = {
  data: string | null;
  style: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
  shadowBlur: number;
  shadowColor: string;
  lineDashOffset: number;
};

export type RecordedText = {
  text: string;
  x: number;
  y: number;
  fillStyle: string | CanvasGradient | CanvasPattern;
};

export type RecordedStrokeText = {
  text: string;
  x: number;
  y: number;
  strokeStyle: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
};

export type RecordedArc = {
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
};

export type RecordedCurve = {
  controlX: number;
  controlY: number;
  x: number;
  y: number;
};

export type FakeDrawingSurface = DrawingSurface & {
  curves: RecordedCurve[];
  shadowBlur: number;
  shadowColor: string;
  strokes: RecordedStroke[];
  fills: Array<string | CanvasGradient | CanvasPattern>;
  texts: RecordedText[];
  strokeTexts: RecordedStrokeText[];
  arcs: RecordedArc[];
  lineDashes: number[][];
  operations: string[];
  globalAlphaValues: number[];
  saveCount: number;
  restoreCount: number;
};

export function createFakeDrawingSurface(): FakeDrawingSurface {
  let globalAlpha = 1;
  const surface: FakeDrawingSurface = {
    shadowBlur: 0,
    shadowColor: "",
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
    lineDashOffset: 0,
    lineCap: "butt",
    lineJoin: "miter",
    font: "",
    textAlign: "start",
    textBaseline: "alphabetic",
    get globalAlpha(): number {
      return globalAlpha;
    },
    set globalAlpha(nextGlobalAlpha: number) {
      globalAlpha = nextGlobalAlpha;
      surface.globalAlphaValues.push(nextGlobalAlpha);
    },
    curves: [],
    strokes: [],
    fills: [],
    texts: [],
    strokeTexts: [],
    arcs: [],
    lineDashes: [],
    operations: [],
    globalAlphaValues: [],
    saveCount: 0,
    restoreCount: 0,
    save() {
      surface.saveCount += 1;
      surface.operations.push("save");
    },
    restore() {
      surface.restoreCount += 1;
      surface.operations.push("restore");
    },
    beginPath() {
      surface.operations.push("beginPath");
    },
    closePath() {
      surface.operations.push("closePath");
    },
    rect() {
      surface.operations.push("rect");
    },
    clip() {
      surface.operations.push("clip");
    },
    moveTo() {
      surface.operations.push("moveTo");
    },
    lineTo() {
      surface.operations.push("lineTo");
    },
    quadraticCurveTo(controlX: number, controlY: number, x: number, y: number) {
      surface.curves.push({ controlX, controlY, x, y });
      surface.operations.push("quadraticCurveTo");
    },
    arc(x: number, y: number, radius: number, startAngle: number, endAngle: number) {
      surface.arcs.push({ x, y, radius, startAngle, endAngle });
      surface.operations.push("arc");
    },
    stroke(path?: Path2D) {
      surface.strokes.push({
        data: path === undefined ? null : (FAKE_PATH_DATA.get(path) ?? null),
        style: surface.strokeStyle,
        lineWidth: surface.lineWidth,
        shadowBlur: surface.shadowBlur,
        shadowColor: surface.shadowColor,
        lineDashOffset: surface.lineDashOffset,
      });
      surface.operations.push("stroke");
    },
    fill(_path?: Path2D) {
      surface.fills.push(surface.fillStyle);
      surface.operations.push("fill");
    },
    setLineDash(segments: number[]) {
      surface.lineDashes.push([...segments]);
      surface.operations.push("setLineDash");
    },
    roundRect() {
      surface.operations.push("roundRect");
    },
    fillText(text: string, x: number, y: number) {
      surface.texts.push({ text, x, y, fillStyle: surface.fillStyle });
      surface.operations.push("fillText");
    },
    strokeText(text: string, x: number, y: number) {
      surface.strokeTexts.push({
        text,
        x,
        y,
        strokeStyle: surface.strokeStyle,
        lineWidth: surface.lineWidth,
      });
      surface.operations.push("strokeText");
    },
    measureText(text: string) {
      return { width: text.length * 10 };
    },
    translate() {
      surface.operations.push("translate");
    },
    scale() {
      surface.operations.push("scale");
    },
  };

  return surface;
}

export function createRingDrawing(): RingDrawing {
  return {
    id: "ring-1",
    kind: "ring",
    style: "normal",
    target: "the short screw",
    center: { x: 500, y: 500 },
  };
}

export function createArrowDrawing(): ArrowDrawing {
  return {
    id: "arrow-1",
    kind: "arrow",
    style: "normal",
    target: "the screw",
    toTarget: "the hole",
    from: { x: 300, y: 400 },
    to: { x: 600, y: 500 },
  };
}

export function createBoxDrawing(): BoxDrawing {
  return {
    id: "box-1",
    kind: "box",
    style: "normal",
    target: "the left panel",
    box: { x: 300, y: 300, width: 200, height: 150 },
  };
}

export function createLabelDrawing(): LabelDrawing {
  return {
    id: "label-1",
    kind: "label",
    style: "normal",
    target: "the dial",
    point: { x: 500, y: 500 },
    text: "Step 2",
  };
}

export function createFigureDrawing(figures: FigureDrawing["figures"]): FigureDrawing {
  return {
    id: "figure-1",
    kind: "figure",
    style: "normal",
    target: "freeform",
    figures,
  };
}

export const TEST_PALETTE: DrawingPalette = {
  white: "#white",
  yellow: "#yellow",
  orange: "#orange",
  red: "#red",
  green: "#green",
  blue: "#blue",
  pink: "#pink",
  brown: "#brown",
  outline: "#outline",
  backdrop: "#backdrop",
};

export function createFakePath(data: string): Path2D {
  const path: Path2D = Object.create(null);

  FAKE_PATH_DATA.set(path, data);

  return path;
}
