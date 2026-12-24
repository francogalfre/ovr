import type { ReactElement } from "react";

import { ExternalArrow } from "@ovr/ui/button/arrow";
import { TEXT_CLASS_NAME } from "@ovr/ui/button/classes";

import { ENGINE_LICENSE_PATH } from "@/room/assets";

const CREDIT_CLASS_NAME = `${TEXT_CLASS_NAME} pointer-events-auto inline-flex min-h-11 items-center gap-1 px-3 whitespace-nowrap`;

export function RoomCredit(): ReactElement {
  return (
    <a href={ENGINE_LICENSE_PATH} target="_blank" rel="noreferrer" className={CREDIT_CLASS_NAME}>
      XR Engine by Niantic Spatial, © 2026
      <ExternalArrow />
    </a>
  );
}
