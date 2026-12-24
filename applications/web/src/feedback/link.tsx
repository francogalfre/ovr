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
      className="pointer-events-auto flex min-h-12 w-full items-center rounded-none text-left text-sm text-corona hover:text-gris focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona"
    >
      {selectFeedbackMessages(language).linkText}
    </a>
  );
}
