import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { Logger } from "@ovr/observability/schema";

import { PictureLibrarySchema } from "@ovr/drawing/library/schema";
import type { PictureLibrary, PictureLibraryLoader } from "@ovr/drawing/library/schema";

const LIBRARY_PATH = "/pictures.json";

export function createLibraryLoader(fetch: AnswerFetcher, logger: Logger): PictureLibraryLoader {
  let loading: Promise<PictureLibrary> | null = null;

  return () => {
    loading ??= readLibrary(fetch).catch((error: Error) => {
      logger.warn("library.failed", { reason: error.message });
      loading = null;

      return {};
    });

    return loading;
  };
}

async function readLibrary(fetch: AnswerFetcher): Promise<PictureLibrary> {
  const response = await fetch(LIBRARY_PATH, {});

  if (!response.ok) {
    throw new Error(`Picture library request failed (status ${response.status})`);
  }

  return PictureLibrarySchema.parse(await response.json()).pictures;
}
