// Turns the OpenMoji line drawings into applications/web/public/pictures.json.
// Usage: npm pack openmoji@17.0.0 && tar xzf openmoji-17.0.0.tgz && bun tools/pictures/build.ts package

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Entry = { emoji: string; hexcode: string; group: string; subgroups: string; skintone: string };
type Picture = { lines: string[]; fills?: string[] };
type Attributes = Record<string, string>;
type Matrix = [number, number, number, number, number, number];

const SOURCE_VIEW_BOX_SIZE = 72;
const SOURCE_MARGIN = 5;
const SCALE = 100 / (SOURCE_VIEW_BOX_SIZE - 2 * SOURCE_MARGIN);
const OUTPUT_PATH = join(import.meta.dir, "../../applications/web/public/pictures.json");
const ELEMENT_PATTERN = /<(path|line|polyline|polygon|circle|ellipse|rect)\s([^>]*?)\/?>/gu;
const NUMBER_PATTERN = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/giu;
const NUMBER = String.raw`([+-]?(?:\d+\.?\d*|\.\d+))[\s,]*`;
const ARC_PATTERN = new RegExp(`${NUMBER.repeat(3)}([01])[\\s,]*([01])[\\s,]*${NUMBER.repeat(2)}`, "gu");

const GROUPS = new Set([
  "food-drink",
  "animals-nature",
  "objects",
  "activities",
  "travel-places",
  "smileys-emotion",
  "people-body",
]);
const UNCLEAR_WITHOUT_COLOR = new Set([
  "🥬",
  "🧂",
  "🍋‍🟩",
  "🌳",
  "🧆",
  "🫔",
  "🥙",
  "🍥",
  "🥮",
  "🥟",
  "🥠",
  "🍢",
  "🍘",
  "🫎",
  "🐦‍🔥",
  "😷",
  "😞",
  "💖",
]);
const SKIPPED_SUBGROUPS = new Set(["time", "family", "person-symbol", "person-fantasy"]);

function round(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function place(value: number, isRelative: boolean): string {
  return round((isRelative ? value : value - SOURCE_MARGIN) * SCALE);
}

function convertArcs(body: string, isRelative: boolean): string {
  return [...body.matchAll(ARC_PATTERN)]
    .map(([, rx, ry, angle, large, sweep, x, y]) =>
      [
        round(Number(rx) * SCALE),
        round(Number(ry) * SCALE),
        angle,
        large,
        sweep,
        place(Number(x), isRelative),
        place(Number(y), isRelative),
      ].join(" "),
    )
    .join(" ");
}

function convertPath(source: string): string {
  let isFirst = true;

  return source.replaceAll(/([a-z])([^a-df-z]*)/giu, (_, command: string, body: string) => {
    const isRelative = command === command.toLowerCase() && !isFirst;
    isFirst = false;

    if (command.toLowerCase() === "z") return "Z";
    if (command.toLowerCase() === "a") return command + convertArcs(body, isRelative);

    const numbers = body.match(NUMBER_PATTERN) ?? [];

    if (command === "m" && !isRelative) {
      const [x, y, ...rest] = numbers.map(Number);
      const tail = rest.length === 0 ? "" : `l${rest.map((n) => place(n, true)).join(" ")}`;

      return `M${place(x ?? 0, false)} ${place(y ?? 0, false)}${tail}`;
    }

    return command + numbers.map((n) => place(Number(n), isRelative)).join(" ");
  });
}

function readAttributes(source: string): Attributes {
  return Object.fromEntries([...source.matchAll(/([\w-]+)="([^"]*)"/gu)].map((m) => [m[1], m[2]]));
}

function readMatrix(transform: string | undefined): Matrix | null {
  let matrix: Matrix = [1, 0, 0, 1, 0, 0];

  for (const [, name = "", body = ""] of (transform ?? "").matchAll(/(\w+)\(([^)]*)\)/gu)) {
    const n = (body.match(NUMBER_PATTERN) ?? []).map(Number);
    const angle = ((n[0] ?? 0) * Math.PI) / 180;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    const [x = 0, y = 0] = n.slice(1);
    const steps: Record<string, Matrix> = {
      matrix: [n[0] ?? 1, n[1] ?? 0, n[2] ?? 0, n[3] ?? 1, n[4] ?? 0, n[5] ?? 0],
      translate: [1, 0, 0, 1, n[0] ?? 0, n[1] ?? 0],
      rotate: [cos, sin, -sin, cos, x - x * cos + y * sin, y - x * sin - y * cos],
    };
    const step = steps[name];

    if (step === undefined) return null;
    matrix = multiply(matrix, step);
  }

  return matrix;
}

function multiply(m: Matrix, n: Matrix): Matrix {
  return [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
  ];
}

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function joinPoints(points: number[], m: Matrix): string {
  const pairs = Array.from({ length: points.length / 2 }, (_, i) =>
    apply(m, points[2 * i] ?? 0, points[2 * i + 1] ?? 0).join(" "),
  );

  return `M${pairs.join("L")}`;
}

function describeEllipse(a: Attributes, m: Matrix): string {
  const rx = Number(a.rx ?? a.r);
  const ry = Number(a.ry ?? a.r);
  const [cx, cy] = [Number(a.cx), Number(a.cy)];
  const angle = (Math.atan2(m[1], m[0]) * 180) / Math.PI;
  const [left, right] = [apply(m, cx - rx, cy), apply(m, cx + rx, cy)];
  const arc = `A${rx} ${ry} ${Math.round(angle)} 1 0`;

  return `M${left.join(" ")}${arc} ${right.join(" ")}${arc} ${left.join(" ")}Z`;
}

function describeElement(name: string, a: Attributes): string | null {
  const m = readMatrix(a.transform);
  const list = (a.points?.match(NUMBER_PATTERN) ?? []).map(Number);
  const [x, y, w, h] = [a.x ?? 0, a.y ?? 0, a.width, a.height].map(Number);

  if (m === null || (name === "path" && a.transform !== undefined)) return null;

  switch (name) {
    case "path":
      return a.d ?? null;
    case "line":
      return joinPoints([a.x1, a.y1, a.x2, a.y2].map(Number), m);
    case "polyline":
      return joinPoints(list, m);
    case "polygon":
      return `${joinPoints(list, m)}Z`;
    case "rect":
      return `${joinPoints([x!, y!, x! + w!, y!, x! + w!, y! + h!, x!, y! + h!], m)}Z`;
    default:
      return describeEllipse(a, m);
  }
}

function convertPicture(svg: string): Picture | null {
  if (/<g[^>]*transform=|<style/u.test(svg)) return null;

  const lines: string[] = [];
  const fills: string[] = [];

  for (const [, name = "", body = ""] of svg.matchAll(ELEMENT_PATTERN)) {
    const attributes = readAttributes(body);
    const source = describeElement(name, attributes);

    if (source === null || /NaN|undefined/u.test(source)) return null;

    const path = convertPath(source);

    if (attributes.fill === "none" && attributes.stroke === undefined) continue;
    (attributes.fill === "none" ? lines : fills).push(path);
  }

  if (lines.length + fills.length === 0) return null;

  return fills.length === 0 ? { lines } : { lines, fills };
}

function isWanted(entry: Entry): boolean {
  return (
    entry.skintone === "" &&
    !UNCLEAR_WITHOUT_COLOR.has(entry.emoji) &&
    GROUPS.has(entry.group) &&
    !SKIPPED_SUBGROUPS.has(entry.subgroups) &&
    !/[♀♂]/u.test(entry.emoji)
  );
}

const root = process.argv[2] ?? "package";
const entries: Entry[] = JSON.parse(readFileSync(join(root, "data/openmoji.json"), "utf8"));
const pictures = Object.fromEntries(
  entries.filter(isWanted).flatMap((entry) => {
    const picture = convertPicture(
      readFileSync(join(root, `black/svg/${entry.hexcode}.svg`), "utf8"),
    );

    return picture === null ? [] : [[entry.emoji.replaceAll("\uFE0F", ""), picture]];
  }),
);
const credit =
  "Drawings by OpenMoji (https://openmoji.org), CC BY-SA 4.0. Changed: converted to path data on a 100 unit square, rounded and drawn in other colors and widths.";

writeFileSync(OUTPUT_PATH, `${JSON.stringify({ credit, pictures })}\n`);
console.log(Object.keys(pictures).length, "pictures");
