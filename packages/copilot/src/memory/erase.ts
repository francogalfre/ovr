import type { EraseEverythingRequest } from "@ovr/copilot/memory/schema";

export async function eraseEverything(request: EraseEverythingRequest): Promise<boolean> {
  if (!(await request.memoryStore.erase())) {
    return false;
  }

  request.clearDrawings();
  request.clearLogs();
  request.keyStore.forgetKey();
  request.preferenceStore.reset();

  return true;
}
