import type { OverlayNotices, OverlayToolDependencies } from "@ovr/drawing/overlay/schema";

const SPANISH_NOTICES: OverlayNotices = { unmarked: "No pude marcar" };

const ENGLISH_NOTICES: OverlayNotices = { unmarked: "Could not mark" };

export function selectOverlayNotices(language: string): OverlayNotices {
  return language.trim().toLowerCase().startsWith("en") ? ENGLISH_NOTICES : SPANISH_NOTICES;
}

export function announceUnmarked(
  { language, showNotice }: Pick<OverlayToolDependencies, "language" | "showNotice">,
  targets: readonly string[],
): void {
  if (targets.length === 0) {
    return;
  }

  showNotice?.(`${selectOverlayNotices(language ?? "").unmarked}: ${targets.join(", ")}.`);
}
