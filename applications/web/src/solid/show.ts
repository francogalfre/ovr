import type { LabelDrawing } from "@ovr/contracts/overlay/drawing";
import type { SketchFigure } from "@ovr/contracts/overlay/figures";
import { MAXIMUM_OBJECT_LABEL_LENGTH } from "@ovr/contracts/object/schema";
import type { ObjectArguments } from "@ovr/contracts/object/schema";

import { normalizeTarget } from "@/overlay/targets";
import type {
  AnchoredObject,
  LocatedObjects,
  ShownObject,
  ShowRequest,
  Solid,
} from "@/solid/schema";
import { removeScreenPictures } from "@/tools/pictures";
import { placeSketches } from "@/tools/place";
import type { ToolDependencies } from "@/tools/schema";

const TARGET_SIDE_RATIOS = { small: 0.12, medium: 0.18, large: 0.26 } as const;

export function showObjects(request: ShowRequest, dependencies: ToolDependencies): void {
  const anchored: AnchoredObject[] = [];
  const onScreen: { id: string; object: ShownObject }[] = [];

  request.objects.forEach((object, index) => {
    const id = `${request.callId}-object-${index + 1}`;
    const placed = anchorObject(id, object, request.located);

    if (placed === null) {
      onScreen.push({ id, object });
      return;
    }

    anchored.push(placed);
  });

  showOnScreen(onScreen, request.objectArguments, dependencies);
  showAnchored(anchored, request, dependencies);
}

function anchorObject(
  id: string,
  { requested, model }: ShownObject,
  located: LocatedObjects,
): AnchoredObject | null {
  const { target, label, name } = requested;
  const point = target === undefined ? undefined : located.points.get(normalizeTarget(target));

  if (target === undefined || point === undefined || model === null) {
    return null;
  }

  const text = label ?? name.slice(0, MAXIMUM_OBJECT_LABEL_LENGTH);

  return { id, target, point, model, text };
}

function showOnScreen(
  entries: readonly { id: string; object: ShownObject }[],
  objectArguments: ObjectArguments,
  dependencies: ToolDependencies,
): void {
  const drawable = entries.filter(
    ({ object }) => object.model !== null || object.strokes.length > 0,
  );
  const figures = placeSketches({
    pictures: drawable.map(({ object }) => ({
      subject: object.requested.name,
      label: object.requested.label,
      strokes: object.strokes,
    })),
    placement: objectArguments.placement,
    at: objectArguments.at,
    size: objectArguments.size,
    isMirrored: dependencies.isMirrored,
    ...dependencies.readViewport(),
  });
  const isScreenPicture = objectArguments.at === null;

  if (isScreenPicture && figures.length > 0) {
    removeScreenPictures(dependencies.drawingStore);
  }

  figures.forEach((figure, index) => {
    const entry = drawable[index];

    if (entry !== undefined) {
      addFigure(entry, figure, isScreenPicture, dependencies);
    }
  });
}

function addFigure(
  { id, object }: { id: string; object: ShownObject },
  figure: SketchFigure,
  isScreenPicture: boolean,
  dependencies: ToolDependencies,
): void {
  dependencies.drawingStore.addDrawing({
    id,
    kind: "figure",
    style: "normal",
    target: object.requested.name,
    figures: [figure],
    isScreenPicture,
  });

  if (object.model !== null) {
    addSolidOfDrawing(id, { model: object.model, anchor: { kind: "figure" } }, dependencies);
  }

  dependencies.drawingStore.keepDrawing(id);
}

function addSolidOfDrawing(id: string, solid: Solid, dependencies: ToolDependencies): void {
  const isDrawn = dependencies.drawingStore.getDrawings().some((entry) => entry.drawing.id === id);

  if (isDrawn) {
    dependencies.solidStore.addSolid(id, solid);
  }
}

function showAnchored(
  anchored: readonly AnchoredObject[],
  { objectArguments, located }: ShowRequest,
  dependencies: ToolDependencies,
): void {
  const sideRatio = TARGET_SIDE_RATIOS[objectArguments.size];

  removeObjectsAt(anchored, dependencies);

  for (const { id, target, point, model, text } of anchored) {
    const drawing: LabelDrawing = { id, kind: "label", style: "normal", target, point, text };

    dependencies.drawingStore.addDrawing(drawing, located.reference);
    addSolidOfDrawing(id, { model, anchor: { kind: "point", target, sideRatio } }, dependencies);
    dependencies.drawingStore.keepDrawing(id);
  }
}

function removeObjectsAt(
  anchored: readonly AnchoredObject[],
  dependencies: ToolDependencies,
): void {
  const targets = new Set(anchored.map(({ target }) => normalizeTarget(target)));

  for (const id of dependencies.solidStore.listSolidIds()) {
    const anchor = dependencies.solidStore.findSolid(id)?.anchor;

    if (anchor?.kind === "point" && targets.has(normalizeTarget(anchor.target))) {
      dependencies.drawingStore.removeDrawing(id);
    }
  }
}
