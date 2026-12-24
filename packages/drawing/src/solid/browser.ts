import type { Object3D } from "three";

import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Logger } from "@ovr/observability/schema";

import type { SceneLookup, SolidSource } from "@ovr/drawing/solid/schema";
import { checkStageSupport } from "@ovr/drawing/solid/support";

export function createSceneLookup(fetch: AnswerFetcher, logger: Logger): SceneLookup {
  return async (request) => {
    const { requestScene } = await import("@ovr/live/object/object");

    return requestScene({ ...request, fetch, logger });
  };
}

export function createSupportCheck(): () => void {
  let isSupported = false;

  return () => {
    if (!isSupported) {
      checkStageSupport(document.createElement("canvas"));
      isSupported = true;
    }
  };
}

export async function buildSolid(source: SolidSource): Promise<Object3D> {
  const { solidEngine } = await import("@ovr/drawing/solid/engine");

  return solidEngine.buildModel(source, readInkColor);
}

function readInkColor(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--color-ink-${name}`).trim();
}
