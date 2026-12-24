import type { Logger } from "@ovr/observability/schema";

import { ENGINE_SCRIPT_PATH } from "@/room/assets";
import type { Engine } from "@/room/binding";
import { ENGINE_DEADLINE_IN_MILLISECONDS } from "@/room/limits";
import type { EngineDocument, EngineScript, EngineWindow } from "@/room/schema/camera";

const LOADED_EVENT_NAME = "xrloaded";

const LOAD_FAILED_MESSAGE = "The room engine could not be loaded.";

export function createEngineLoader<Script extends EngineScript>(
  browserWindow: EngineWindow,
  browserDocument: EngineDocument<Script>,
  logger: Logger,
): () => Promise<Engine> {
  let pending: Promise<Engine> | null = null;

  return function loadEngine(): Promise<Engine> {
    pending ??= injectEngine(browserWindow, browserDocument).catch((error: Error) => {
      pending = null;
      logger.warn("room.engine.failed", { reason: error.message });
      throw error;
    });

    return pending;
  };
}

function injectEngine<Script extends EngineScript>(
  browserWindow: EngineWindow,
  browserDocument: EngineDocument<Script>,
): Promise<Engine> {
  const loadedEngine = browserWindow.XR8;

  if (loadedEngine !== undefined) {
    return Promise.resolve(loadedEngine);
  }

  return new Promise<Engine>((resolve, reject) => {
    let isSettled = false;
    let timerId = 0;
    const script = browserDocument.createElement("script");

    function cleanup(): void {
      browserWindow.clearTimeout(timerId);
      browserWindow.removeEventListener(LOADED_EVENT_NAME, finish);
      script.removeEventListener("error", fail);
    }

    function finish(): void {
      if (isSettled) {
        return;
      }

      const engine = browserWindow.XR8;

      if (engine === undefined) {
        fail();
        return;
      }

      isSettled = true;
      cleanup();
      resolve(engine);
    }

    function fail(): void {
      if (isSettled) {
        return;
      }

      isSettled = true;
      cleanup();
      script.remove();
      reject(new Error(LOAD_FAILED_MESSAGE));
    }

    timerId = browserWindow.setTimeout(fail, ENGINE_DEADLINE_IN_MILLISECONDS);
    browserWindow.addEventListener(LOADED_EVENT_NAME, finish);
    script.addEventListener("error", fail);
    script.src = ENGINE_SCRIPT_PATH;
    script.setAttribute("data-preload-chunks", "slam");
    browserDocument.head.append(script);
  });
}
