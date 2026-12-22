export const UNSUPPORTED_MESSAGE = "3D does not work on this device";

export function checkStageSupport(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("webgl2");

  if (context === null) {
    throw new Error(UNSUPPORTED_MESSAGE);
  }

  context.getExtension("WEBGL_lose_context")?.loseContext();
}
