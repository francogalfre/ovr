import type { OverlayCaptureResult } from "@/overlay/schema";

export async function encodeImage(image: Blob): Promise<OverlayCaptureResult> {
  const bytes = new Uint8Array(await image.arrayBuffer());
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return { base64: btoa(binary), sizeInBytes: bytes.byteLength };
}
