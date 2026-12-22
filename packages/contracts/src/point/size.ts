export function calculateBase64ByteLength(base64: string): number {
  const paddingLength = base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0;

  return Math.floor((base64.length * 3) / 4) - paddingLength;
}
