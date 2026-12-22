import type { ReactElement } from "react";

import type { Provider } from "@ovr/contracts/provider/schema";

import { selectOfflineMessage } from "@/offline/messages";

export type OfflineNoticeProps = {
  isOnline: boolean;
  language: string;
  provider: Provider;
};

export function OfflineNotice({
  isOnline,
  language,
  provider,
}: OfflineNoticeProps): ReactElement | null {
  if (isOnline) {
    return null;
  }

  return (
    <p
      role="status"
      className="w-full rounded-md border border-gris/50 bg-umbra px-4 py-2 text-center text-sm leading-5 text-corona"
    >
      {selectOfflineMessage(language, provider)}
    </p>
  );
}
