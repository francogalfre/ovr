import type { HandsArguments } from "@ovr/contracts/hands/schema";
import type { LiveToolOutput } from "@ovr/contracts/live/contract";

import type { HandsStore } from "@ovr/drawing/hands/store";
import type { ObjectDependencies } from "@ovr/drawing/object/schema";
import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";

export type HandsDependencies = OverlayToolDependencies &
  Pick<ObjectDependencies, "checkSolidSupport" | "solidStore" | "solidClock"> & {
    handsStore: HandsStore;
  };

export type HandsOptions = { shouldKeep: boolean };

export type HandsRun = {
  callId: string;
  request: HandsArguments;
  dependencies: HandsDependencies;
  shouldKeep: boolean;
  generation: number;
  clearCount: number;
};

export type HandsAnswer = { output: LiveToolOutput; missing: string[] };

export type HandsShow = {
  key: string;
  callId: string;
  generation: number;
  clearCount: number;
  answer: Promise<HandsAnswer>;
  isSettled: boolean;
};
