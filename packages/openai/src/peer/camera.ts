import type { CameraAttachment } from "@ovr/openai/peer/schema";

export async function attachCameraTrack(attachment: CameraAttachment): Promise<void> {
  try {
    await attachment.sender.replaceTrack(attachment.track);
  } catch (error) {
    attachment.logger.warn("openai.camera.attach.failed", {
      message: error instanceof Error ? error.message : "",
    });
  }
}
