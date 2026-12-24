export async function loadRoomModules(): Promise<void> {
  await Promise.all([import("@/room/plan"), import("@/room/place"), import("@/room/fill")]);
}
