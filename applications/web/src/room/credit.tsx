import type { ReactElement } from "react";

import { ENGINE_LICENSE_PATH } from "@/room/assets";

export function RoomCredit(): ReactElement {
  return (
    <a
      href={ENGINE_LICENSE_PATH}
      target="_blank"
      rel="noreferrer"
      className="pointer-events-auto whitespace-nowrap text-xs text-gris underline decoration-gris/50 underline-offset-2 hover:text-corona"
    >
      XR Engine by Niantic Spatial, © 2026
    </a>
  );
}
