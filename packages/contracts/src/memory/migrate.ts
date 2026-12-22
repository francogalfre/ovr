import { z } from "zod";

import type { JsonValue } from "@ovr/contracts/live/contract";
import { MEMORY_VERSION } from "@ovr/contracts/memory/limits";
import { MemoryRecordSchema } from "@ovr/contracts/memory/schema";
import type { MemoryMigration, MemoryReading } from "@ovr/contracts/memory/schema";

export const MEMORY_MIGRATIONS: readonly MemoryMigration[] = [];

const VersionSchema = z.object({ version: z.number().int() });

export function isNewerMemoryRecord(stored: JsonValue): boolean {
  return (VersionSchema.safeParse(stored).data?.version ?? 0) > MEMORY_VERSION;
}

export function readMemoryRecord(
  stored: JsonValue,
  migrations: readonly MemoryMigration[] = MEMORY_MIGRATIONS,
): MemoryReading {
  if (isNewerMemoryRecord(stored)) {
    return { status: "newer" };
  }

  const parsed = MemoryRecordSchema.safeParse(migrate(stored, migrations));

  return parsed.success ? { status: "readable", record: parsed.data } : { status: "unreadable" };
}

function migrate(stored: JsonValue, migrations: readonly MemoryMigration[]): JsonValue {
  let record = stored;

  for (const { from, upgrade } of migrations) {
    if (VersionSchema.safeParse(record).data?.version === from) {
      record = upgrade(record);
    }
  }

  return record;
}
