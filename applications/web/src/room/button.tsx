import type { ReactElement } from "react";

import { selectRoomLabel } from "@/room/messages";
import type { RoomControls } from "@/room/schema/state";
import { PRIMARY_TOGGLE_CLASS_NAME, QUIET_TOGGLE_CLASS_NAME } from "@/session/toggle";

export type RoomButtonProps = {
  room: RoomControls;
  language: string;
};

export function RoomButton({ room, language }: RoomButtonProps): ReactElement {
  return (
    <button
      type="button"
      aria-label={selectRoomLabel(room, language)}
      aria-pressed={room.isOn}
      onClick={room.toggle}
      className={room.isOn ? PRIMARY_TOGGLE_CLASS_NAME : QUIET_TOGGLE_CLASS_NAME}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        className="size-5"
      >
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" />
        <path d="M4 7.5l8 4.5 8-4.5M12 12v9" />
      </svg>
    </button>
  );
}
