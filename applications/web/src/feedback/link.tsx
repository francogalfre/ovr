import type { ReactElement } from "react";

import { buildFeedbackAddress } from "@/feedback/address";
import { selectFeedbackMessages } from "@/feedback/messages";
import type { FeedbackRequest } from "@/feedback/schema";

export function FeedbackLink({ provider, language }: FeedbackRequest): ReactElement {
  return (
    <a
      href={buildFeedbackAddress({ provider, language })}
      target="_blank"
      rel="noopener noreferrer"
      className="pointer-events-auto inline-flex items-center justify-center rounded-full border border-gris/50 bg-umbra px-4 py-2 text-sm text-gris pointer-coarse:min-h-11 hover:text-corona focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {selectFeedbackMessages(language).linkText}
    </a>
  );
}
