import type { EraseEverythingRequest } from "@/memory/schema";

export async function eraseEverything(request: EraseEverythingRequest): Promise<void> {
  const erasure = request.memoryStore.erase();

  request.clearDrawings();
  request.clearLogs();
  request.keyStore.forgetKey();
  request.preferenceStore.reset();

  await erasure;
}
