import { z } from "zod";

import type { JsonValue } from "@ovr/contracts/live/contract";
import { MemoryRecordSchema } from "@ovr/contracts/memory/schema";
import type { MemoryMigration, MemoryRecord } from "@ovr/contracts/memory/schema";

export const MEMORY_MIGRATIONS: readonly MemoryMigration[] = [];

const VersionSchema = z.object({ version: z.number().int() });

export function migrateMemoryRecord(
  stored: JsonValue,
  migrations: readonly MemoryMigration[] = MEMORY_MIGRATIONS,
): MemoryRecord | null {
  let record = stored;

  for (const { from, upgrade } of migrations) {
    if (VersionSchema.safeParse(record).data?.version === from) {
      record = upgrade(record);
    }
  }

  return MemoryRecordSchema.safeParse(record).data ?? null;
}
