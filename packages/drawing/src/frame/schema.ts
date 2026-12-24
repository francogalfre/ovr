import type { ReferenceFrame } from "@ovr/contracts/overlay/drawing";

export type CheckFrame = {
  image: string;
  reference: ReferenceFrame;
};

export type UnusableFrame = {
  reason: string;
};
