import type { Logger } from "@ovr/observability/schema";

import type { PlayableVideo } from "@ovr/gemini/video/schema";

export function playFrameVideo(video: PlayableVideo, logger: Logger): void {
  void video.play().catch((error: Error) => {
    logger.warn("gemini.video.play.failed", { errorName: error.name });
  });
}
