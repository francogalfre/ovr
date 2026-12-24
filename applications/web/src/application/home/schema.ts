import type { KeyStore } from "@ovr/contracts/key/schema";
import type { Provider } from "@ovr/contracts/provider/schema";
import type { KeyMessages } from "@ovr/ui/key/messages";

export type HomeStartRequest<Launch> = {
  store: KeyStore;
  provider: Provider;
  apiKey: string | null;
  isChangingKey: boolean;
  draftKey: string;
  shouldRemember: boolean;
  messages: KeyMessages;
  prepare: () => Launch;
};

export type HomeStartResult<Launch> =
  | { isStarted: true; launch: Launch }
  | { isStarted: false; errorMessage: string };
