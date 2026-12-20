import type {
  ArrowDrawing,
  BoxDrawing,
  LabelDrawing,
  RingDrawing,
} from "@ovr/contracts/overlay/drawing";
import type { DrawingSurface } from "@/overlay/schema";

export type RecordedStroke = {
  style: string | CanvasGradient | CanvasPattern;
  lineWidth: number;
};

export type RecordedText = {
  text: string;
  x: number;
  y: number;
  fillStyle: string | CanvasGradient | CanvasPattern;
};

export type FakeDrawingSurface = DrawingSurface & {
  strokes: RecordedStroke[];
  fills: Array<string | CanvasGradient | CanvasPattern>;
  texts: RecordedText[];
  operations: string[];
  globalAlphaValues: number[];
  saveCount: number;
  restoreCount: number;
};

export function createFakeDrawingSurface(): FakeDrawingSurface {
  let globalAlpha = 1;
  const surface: FakeDrawingSurface = {
    strokeStyle: "",
    fillStyle: "",
    lineWidth: 1,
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
    strokes: [],
    fills: [],
    texts: [],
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
    moveTo() {
      surface.operations.push("moveTo");
    },
    lineTo() {
      surface.operations.push("lineTo");
    },
    quadraticCurveTo() {
      surface.operations.push("quadraticCurveTo");
    },
    arc() {
      surface.operations.push("arc");
    },
    stroke() {
      surface.strokes.push({ style: surface.strokeStyle, lineWidth: surface.lineWidth });
      surface.operations.push("stroke");
    },
    fill() {
      surface.fills.push(surface.fillStyle);
      surface.operations.push("fill");
    },
    roundRect() {
      surface.operations.push("roundRect");
    },
    fillText(text: string, x: number, y: number) {
      surface.texts.push({ text, x, y, fillStyle: surface.fillStyle });
      surface.operations.push("fillText");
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
