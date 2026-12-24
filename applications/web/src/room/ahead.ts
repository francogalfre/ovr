import { createPrefetch } from "@ovr/drawing/room/prefetch";

import { ENGINE_SCRIPT_PATH, ENGINE_SLAM_PATH } from "@/room/assets";

export const prefetchEngine = createPrefetch({
  fetch: (path, options) => fetch(path, options),
  paths: [ENGINE_SCRIPT_PATH, ENGINE_SLAM_PATH],
});
