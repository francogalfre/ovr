import type { Diagram, DiagramLink } from "@ovr/contracts/diagram/schema";
import type { PixelPoint, PixelSize } from "@ovr/contracts/overlay/schema";

import type { PixelBox } from "@ovr/drawing/overlay/schema";

export type TextMeasure = (text: string, font: string) => number;

export type DiagramFlow = "horizontal" | "vertical";

export type DiagramStyle = {
  labelSizeInPixels: number;
  detailSizeInPixels: number;
  wrapWidthInPixels: number;
  hasDetails: boolean;
};

export type DiagramCandidate = DiagramStyle & {
  flow: DiagramFlow;
  bandCount: number;
};

export type NodeContent = {
  id: string;
  labelLines: readonly string[];
  detailLines: readonly string[];
  size: PixelSize;
};

export type PlacedNode = NodeContent & {
  box: PixelBox;
  order: number;
};

export type LayeredLink = {
  from: string;
  to: string;
  label?: string | undefined;
  isBack: boolean;
};

export type Layering = {
  layers: readonly (readonly string[])[];
  links: readonly LayeredLink[];
};

export type Curve = {
  start: PixelPoint;
  control: PixelPoint;
  end: PixelPoint;
};

export type Caption = {
  text: string;
  box: PixelBox;
};

export type PlacedLink = Curve & {
  base: PixelPoint;
  head: readonly [PixelPoint, PixelPoint, PixelPoint];
  caption: Caption | null;
};

export type DiagramLayout = {
  style: DiagramStyle;
  title: Caption | null;
  nodes: readonly PlacedNode[];
  links: readonly PlacedLink[];
  isFitting: boolean;
  isClean: boolean;
};

export type DiagramLayoutRequest = {
  area: PixelBox;
  measure: TextMeasure;
};

export type DiagramScreenRequest = {
  screenSize: PixelSize;
  measure: TextMeasure;
};

export type Span = {
  along: number;
  across: number;
};

export type ArrangeRequest = {
  layering: Layering;
  contents: ReadonlyMap<string, NodeContent>;
  candidate: DiagramCandidate;
  measure: TextMeasure;
};

export type Arrangement = {
  nodes: PlacedNode[];
  size: PixelSize;
};

export type Band = {
  layers: NodeContent[][];
  gaps: number[];
  along: number;
  across: number;
};

export type RouteRequest = {
  link: LayeredLink;
  from: PixelBox;
  to: PixelBox;
  others: readonly PixelBox[];
  area: PixelBox;
};

export type Route = {
  curve: Curve;
  isClean: boolean;
};

export type CaptionRequest = {
  text: string;
  size: PixelSize;
  curve: Curve;
  blocked: readonly PixelBox[];
  area: PixelBox;
};

export type ComposeRequest = DiagramLayoutRequest & {
  diagram: Diagram;
  layering: Layering;
  candidate: DiagramCandidate;
};

export type LinkSet = {
  links: PlacedLink[];
  isClean: boolean;
};

export type Walk = {
  links: readonly DiagramLink[];
  visited: Set<string>;
  active: Set<string>;
  backLinks: Set<DiagramLink>;
};

export type WrapRequest = {
  text: string;
  font: string;
  widthInPixels: number;
  measure: TextMeasure;
};
