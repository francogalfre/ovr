import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectOfflineMessage } from "@/offline/messages";

export type OfflineNoticeProps = {
  isOnline: boolean;
  language: string;
  provider: Provider;
};

export function OfflineNotice({ isOnline, language }: OfflineNoticeProps): ReactElement | null {
  if (isOnline) {
    return null;
  }

  return (
    <p role="status" className="w-full text-center text-xs leading-4 text-corona">
      {selectOfflineMessage(language)}
    </p>
  );
}
