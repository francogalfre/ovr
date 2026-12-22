import { z } from "zod";

import type { DecodedDataChannelMessage } from "@ovr/gemini/peer/schema";

export function decodeDataChannelMessage(event: MessageEvent): DecodedDataChannelMessage | null {
  return decodeText(event) ?? decodeBuffer(event) ?? decodeView(event);
}

function decodeText(event: MessageEvent): DecodedDataChannelMessage | null {
  const text = z.string().safeParse(event.data);

  if (!text.success) {
    return null;
  }

  return {
    text: text.data,
    encoding: "text",
    byteLength: new TextEncoder().encode(text.data).byteLength,
  };
}

function decodeBuffer(event: MessageEvent): DecodedDataChannelMessage | null {
  const buffer = z.instanceof(ArrayBuffer).safeParse(event.data);

  if (!buffer.success) {
    return null;
  }

  return {
    text: new TextDecoder().decode(buffer.data),
    encoding: "array_buffer",
    byteLength: buffer.data.byteLength,
  };
}

function decodeView(event: MessageEvent): DecodedDataChannelMessage | null {
  const view = z
    .custom<ArrayBufferView>((candidate) => ArrayBuffer.isView(candidate))
    .safeParse(event.data);

  if (!view.success) {
    return null;
  }

  const bytes = new Uint8Array(view.data.buffer, view.data.byteOffset, view.data.byteLength);

  return {
    text: new TextDecoder().decode(bytes),
    encoding: "array_buffer_view",
    byteLength: view.data.byteLength,
  };
}
