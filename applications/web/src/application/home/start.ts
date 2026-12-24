import { parseApiKey } from "@ovr/contracts/key/schema";
import { describeKeyError } from "@ovr/ui/key/error";

import type { HomeStartRequest, HomeStartResult } from "@/application/home/schema";

export function startFromHome<Launch>(request: HomeStartRequest<Launch>): HomeStartResult<Launch> {
  const isUsingHeldKey = request.apiKey !== null && !request.isChangingKey;

  if (!isUsingHeldKey) {
    const parsedKey = parseApiKey(request.provider, request.draftKey);

    if (!parsedKey.success) {
      return {
        isStarted: false,
        errorMessage: describeKeyError(request.draftKey, request.provider, request.messages),
      };
    }

    const saveResult = request.store.saveKey({
      provider: request.provider,
      apiKey: parsedKey.data,
      shouldRemember: request.shouldRemember,
    });

    if (!saveResult.wasSaved) {
      return {
        isStarted: false,
        errorMessage: describeKeyError(request.draftKey, request.provider, request.messages),
      };
    }
  }

  return { isStarted: true, launch: request.prepare() };
}
