import type { Logger } from "@ovr/observability/schema";
import { findPoints } from "@ovr/live/point/point";
import type { PointFetcher } from "@ovr/contracts/point/schema";

import type { OverlayPointLookup } from "@ovr/drawing/overlay/schema";

export function createOverlayPointLookup(fetch: PointFetcher, logger?: Logger): OverlayPointLookup {
  return (request) => {
    if (logger === undefined) {
      return findPoints({ ...request, fetch });
    }

    return findPoints({ ...request, fetch, logger });
  };
}
