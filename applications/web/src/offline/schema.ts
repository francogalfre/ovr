import type { Provider } from "@ovr/contracts/provider/schema";

export type OfflineRequest = {
  url: string;
  method: string;
  mode: string;
};

export type OfflineStrategy = "navigation" | "shell";

export type OfflineMessages = Record<Provider, string>;

export type ConnectionSource = {
  isOnline: () => boolean;
  subscribe: (listener: () => void) => () => void;
};

export type OfflineWorkerEvent = {
  waitUntil: (work: Promise<unknown>) => void;
};

export type OfflineFetchEvent = OfflineWorkerEvent & {
  request: Request;
  respondWith: (response: Promise<Response>) => void;
};

export type OfflineWorkerScope = {
  location: { origin: string };
  addEventListener: {
    (name: "install", listener: (event: OfflineWorkerEvent) => void): void;
    (name: "activate", listener: (event: OfflineWorkerEvent) => void): void;
    (name: "fetch", listener: (event: OfflineFetchEvent) => void): void;
  };
};
