import type {
  ChannelAttachment,
  GeminiSessionRuntime,
  PeerAttempt,
} from "@ovr/gemini/controllers/schema";
import { decodeDataChannelMessage } from "@ovr/gemini/peer/message";

export function handleChannelMessage(
  runtime: GeminiSessionRuntime,
  attempt: PeerAttempt,
  attachment: ChannelAttachment,
  event: MessageEvent,
): void {
  if (runtime.peerConnection !== attempt.peerConnection) {
    return;
  }

  const message = decodeDataChannelMessage(event);

  if (message === null) {
    runtime.logger.warn("gemini.channel.message.not_text", {
      objectTag: Object.prototype.toString.call(event.data),
      remote: attachment.isRemote,
    });
    return;
  }

  if (message.encoding !== "text" && !attachment.hasLoggedBinaryMessage) {
    attachment.hasLoggedBinaryMessage = true;
    runtime.logger.info("gemini.channel.message.decoded", {
      encoding: message.encoding,
      byteLength: message.byteLength,
      remote: attachment.isRemote,
    });
  }

  attempt.handleServerEvent(message.text);
}
