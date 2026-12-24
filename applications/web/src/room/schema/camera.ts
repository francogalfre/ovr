import type { RefObject } from "react";

import type { Logger } from "@ovr/observability/schema";
import type { RoomPose, RoomVector } from "@ovr/drawing/room/geometry";
import type { RoomFailure } from "@ovr/drawing/room/state";

import type { CameraStatus, CameraTimers } from "@/camera/schema";
import type { Engine } from "@/room/binding";
import type { RoomStore } from "@/room/schema/state";

export type RoomTrack = {
  stop: () => void;
  addEventListener: (eventName: "ended", listener: () => void) => void;
  removeEventListener: (eventName: "ended", listener: () => void) => void;
};

export type RoomStream = {
  getTracks: () => readonly RoomTrack[];
  getVideoTracks: () => readonly RoomTrack[];
};

export type RoomListeners<Stream extends RoomStream = MediaStream> = {
  onStream: (stream: Stream) => void;
  onAsking: () => void;
  onPose: (pose: RoomPose) => void;
  onTracking: (isTracking: boolean) => void;
  onFailure: () => void;
};

export type RoomStartRequest<Stream extends RoomStream = MediaStream> = {
  canvas: HTMLCanvasElement;
  listeners: RoomListeners<Stream>;
};

export type RoomAdapter<Stream extends RoomStream = MediaStream> = {
  start: (request: RoomStartRequest<Stream>) => Promise<void>;
  stop: () => void;
  rest: (isResting: boolean) => void;
  readPoints: () => readonly RoomVector[];
};

export type RoomCameraRequest<Stream extends RoomStream = MediaStream> = {
  adapter: RoomAdapter<Stream>;
  store: RoomStore;
  canvas: HTMLCanvasElement;
  readTime: () => number;
  showStream: (stream: Stream) => void;
  reportStatus: (status: CameraStatus) => void;
  fail: (failure: RoomFailure) => void;
  timers: CameraTimers;
  logger: Logger;
};

export type RoomConnectionProps = {
  isOpen: boolean;
  isResting: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  videoElementRef: RefObject<HTMLVideoElement | null>;
  onTrackChange: (track: MediaStreamTrack | null) => void;
  onStatusChange: (status: CameraStatus) => void;
};

export type EngineWindow = {
  XR8?: Engine;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
  setTimeout: (callback: () => void, delayInMilliseconds: number) => number;
  clearTimeout: (timerId: number) => void;
};

export type EngineScript = {
  src: string;
  setAttribute: (name: string, value: string) => void;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
  remove: () => void;
};

export type EngineDocument<Script extends EngineScript = EngineScript> = {
  createElement: (tagName: "script") => Script;
  head: { append: (script: Script) => void };
};
