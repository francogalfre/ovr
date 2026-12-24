import type { OverlayToolDependencies } from "@ovr/drawing/overlay/schema";
import type { RoomTools } from "@ovr/drawing/room/state";
import type { Viewport } from "@ovr/drawing/screen/schema";
import type { SketchLookup } from "@ovr/drawing/sketch/schema";
import type { SolidToolPorts } from "@ovr/drawing/solid/schema";

export type ObjectDependencies = OverlayToolDependencies &
  SolidToolPorts & {
    findSketch: SketchLookup;
    language: string;
    isCurrentSession: () => boolean;
    isSameCamera: () => boolean;
    isCameraLive: () => boolean;
    readViewport: () => Viewport;
    isMirrored: boolean;
    isPageHidden: () => boolean;
    room: RoomTools;
  };
