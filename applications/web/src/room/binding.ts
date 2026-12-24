export type EngineModule = {
  name: string;
  onCameraStatusChange?: (event: EngineCameraEvent) => void;
  onStart?: (event: EngineStartEvent) => void;
  onUpdate?: (event: EngineUpdateEvent) => void;
  onException?: (error: Error) => void;
};

export type EngineCameraEvent = {
  status: string;
  stream?: MediaStream;
};

export type EngineStartEvent = {
  canvasWidth: number;
  canvasHeight: number;
};

export type EngineUpdateEvent = {
  processCpuResult: { reality?: EngineReality };
};

export type EngineVector = { x: number; y: number; z: number };

export type EngineReality = {
  position?: EngineVector;
  rotation?: EngineVector & { w: number };
  intrinsics?: ArrayLike<number>;
  trackingStatus?: string;
  worldPoints?: readonly { position: EngineVector; confidence?: number }[];
};

export type EngineDisplay = {
  cam: {
    pixelRectWidth: number;
    pixelRectHeight: number;
    nearClipPlane: number;
    farClipPlane: number;
  };
  origin: { x: number; y: number; z: number };
  facing: { w: number; x: number; y: number; z: number };
};

export type Engine = {
  XrController: {
    configure: (options: { enableWorldPoints: boolean }) => void;
    pipelineModule: () => EngineModule;
    updateCameraProjectionMatrix: (display: EngineDisplay) => void;
  };
  GlTextureRenderer: { pipelineModule: () => EngineModule };
  addCameraPipelineModules: (modules: EngineModule[]) => void;
  clearCameraPipelineModules: () => void;
  run: (options: { canvas: HTMLCanvasElement }) => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
};

export type EngineDependencies = {
  loadEngine: () => Promise<Engine>;
};

export type EngineState = {
  engine: Engine | null;
  generation: number;
  reality: EngineReality | undefined;
  isResting: boolean;
};

declare global {
  interface Window {
    XR8?: Engine;
  }
}
