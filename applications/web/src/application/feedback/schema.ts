import type { Provider } from "@ovr/contracts/provider/schema";

export type FeedbackRequest = {
  provider: Provider;
  language: string;
};
