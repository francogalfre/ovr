// Everything that needs Three.js, loaded on the first hands.
import { loadHandAsset } from "@ovr/drawing/hands/model/rig";
import type {
  HandAssets,
  HandsStage,
  HandsStageEnvironment,
} from "@ovr/drawing/hands/scene/schema";
import { createHandsStage } from "@ovr/drawing/hands/scene/stage";

const MODEL_PATH = "/hands";

export async function startHandsStage(
  container: HTMLElement,
  environment: HandsStageEnvironment,
): Promise<HandsStage> {
  const [left, right] = await Promise.all([
    loadHandAsset(`${MODEL_PATH}/left.glb`, "left"),
    loadHandAsset(`${MODEL_PATH}/right.glb`, "right"),
  ]);
  const assets: HandAssets = { left, right };

  return createHandsStage({ container, environment, assets });
}
