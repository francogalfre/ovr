import type { ReactElement } from "react";

import { ENGINE_LICENSE_PATH } from "@/room/assets";

export function RoomCredit(): ReactElement {
  return (
    <a
      href={ENGINE_LICENSE_PATH}
      target="_blank"
      rel="noreferrer"
      className="pointer-events-auto max-w-64 text-xs text-gris underline"
    >
      XR Engine by Niantic Spatial, Copyright © 2026 Niantic Spatial, Inc., provided without
      warranties
    </a>
  );
}
