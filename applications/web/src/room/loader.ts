import { ENGINE_SCRIPT_PATH } from "@/room/assets";
import type { Engine } from "@/room/binding";
import { ENGINE_DEADLINE_IN_MILLISECONDS } from "@/room/limits";

const LOADED_EVENT_NAME = "xrloaded";

const LOAD_FAILED_MESSAGE = "The room engine could not be loaded.";

export function createEngineLoader(document: Document): () => Promise<Engine> {
  let pending: Promise<Engine> | null = null;

  return function loadEngine(): Promise<Engine> {
    pending ??= injectEngine(document).catch((error: Error) => {
      pending = null;
      throw error;
    });

    return pending;
  };
}

function injectEngine(document: Document): Promise<Engine> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = (): void => {
      script.remove();
      reject(new Error(LOAD_FAILED_MESSAGE));
    };
    const deadline = window.setTimeout(fail, ENGINE_DEADLINE_IN_MILLISECONDS);
    const finish = (): void => {
      window.clearTimeout(deadline);

      if (window.XR8 === undefined) {
        fail();
        return;
      }

      resolve(window.XR8);
    };

    window.addEventListener(LOADED_EVENT_NAME, finish, { once: true });
    script.addEventListener("error", fail, { once: true });
    script.src = ENGINE_SCRIPT_PATH;
    script.dataset["preloadChunks"] = "slam";
    document.head.append(script);
  });
}
