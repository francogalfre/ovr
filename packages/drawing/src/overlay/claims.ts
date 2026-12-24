import { findRequestedLabel } from "@ovr/live/point/label";

import type { MarkClaims, MarkRecord } from "@ovr/drawing/overlay/schema";

const MAXIMUM_RECORD_COUNT = 50;

export function createMarkClaims(): MarkClaims {
  let records: readonly MarkRecord[] = [];
  let callCount = 0;

  return {
    begin: () => {
      callCount += 1;

      return callCount;
    },
    record: (sequence, targets) => {
      const added = targets.map((target) => ({ sequence, target }));

      records = [...records, ...added].slice(-MAXIMUM_RECORD_COUNT);
    },
    isOutdated: (sequence, target) =>
      records.some(
        (record) =>
          record.sequence > sequence && findRequestedLabel(target, [record.target]) !== null,
      ),
  };
}

export const sharedMarkClaims = createMarkClaims();
