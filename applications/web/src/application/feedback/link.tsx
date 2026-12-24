import type { ReactElement } from "react";

import { ROW_CLASS_NAME } from "@ovr/ui/button/classes";

import { buildFeedbackAddress } from "@/application/feedback/address";
import { selectFeedbackMessages } from "@/application/feedback/messages";
import type { FeedbackRequest } from "@/application/feedback/schema";

export function FeedbackLink({ provider, language }: FeedbackRequest): ReactElement {
  return (
    <a
      href={buildFeedbackAddress({ provider, language })}
      target="_blank"
      rel="noopener noreferrer"
      className={ROW_CLASS_NAME}
    >
      {selectFeedbackMessages(language).linkText}
    </a>
  );
}
