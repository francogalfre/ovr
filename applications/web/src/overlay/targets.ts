import type { OverlayItem } from "@ovr/contracts/overlay/schema";
import { MAXIMUM_LABEL_COUNT } from "@ovr/contracts/point/limits";

export function normalizeTarget(target: string): string {
  return target.trim().toLowerCase();
}

export function collectTargets(items: readonly OverlayItem[]): string[] {
  const targets = new Map<string, string>();

  for (const item of items) {
    addTarget(targets, item.target);

    if (item.kind === "arrow" && item.to !== undefined) {
      addTarget(targets, item.to);
    }
  }

  return [...targets.values()];
}

export function collectOutlineTargets(items: readonly OverlayItem[]): Set<string> {
  return new Set(
    items.filter((item) => item.kind === "outline").map((item) => normalizeTarget(item.target)),
  );
}

export function addTarget(targets: Map<string, string>, target: string): void {
  const normalizedTarget = normalizeTarget(target);

  if (!targets.has(normalizedTarget)) {
    targets.set(normalizedTarget, target);
  }
}

export function chunkTargets(targets: readonly string[]): string[][] {
  const chunks: string[][] = [];

  for (let start = 0; start < targets.length; start += MAXIMUM_LABEL_COUNT) {
    chunks.push(targets.slice(start, start + MAXIMUM_LABEL_COUNT));
  }

  return chunks;
}
