import type { LiveTranscript } from "@ovr/contracts/live/contract";
import type { TranscriptCaption, TranscriptFragment } from "@ovr/openai/events/schema";
import { OPENAI_CAPTION_GAP_IN_MILLISECONDS } from "@ovr/openai/limits";

export function createTranscriptGrouper(): (fragment: TranscriptFragment) => LiveTranscript {
  let caption: TranscriptCaption | null = null;

  return function groupFragment(fragment) {
    const text = readContinuedText(caption, fragment) + fragment.delta;

    caption = {
      source: fragment.source,
      text,
      endInMilliseconds: fragment.endInMilliseconds,
    };

    return { source: fragment.source, text };
  };
}

function readContinuedText(
  caption: TranscriptCaption | null,
  fragment: TranscriptFragment,
): string {
  if (caption === null || caption.source !== fragment.source) {
    return "";
  }

  const gapInMilliseconds = fragment.startInMilliseconds - caption.endInMilliseconds;

  return gapInMilliseconds > OPENAI_CAPTION_GAP_IN_MILLISECONDS ? "" : caption.text;
}
