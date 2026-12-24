export const FOCUS_CLASS_NAME =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-corona";

export const MOTION_CLASS_NAME =
  "transition-[color,background-color,border-color,opacity,scale,rotate] duration-150";

export const PRESS_CLASS_NAME = `cursor-pointer ${MOTION_CLASS_NAME} ${FOCUS_CLASS_NAME} motion-safe:active:scale-[0.98]`;

export const PRIMARY_CLASS_NAME = `${PRESS_CLASS_NAME} rounded-full bg-corona text-sm font-medium text-umbra hover:bg-corona/85 active:bg-corona/75`;

export const WAITING_CLASS_NAME = `${PRESS_CLASS_NAME} rounded-full bg-corona/12 text-sm font-medium text-corona/60`;

export const OUTLINE_CLASS_NAME = `${PRESS_CLASS_NAME} rounded-full border border-gris/50 px-4 py-2 text-xs hover:border-gris hover:bg-corona/10 active:bg-corona/15 active:text-corona aria-disabled:pointer-events-none aria-disabled:opacity-50`;

export const TEXT_CLASS_NAME = `${PRESS_CLASS_NAME} rounded-full text-xs text-gris hover:text-corona active:text-corona`;

export const ROW_CLASS_NAME = `${PRESS_CLASS_NAME} pointer-events-auto -mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center rounded-full px-3 text-left text-sm text-corona hover:bg-corona/[0.07] active:bg-corona/12`;

export const CHECKBOX_CLASS_NAME = `${PRESS_CLASS_NAME} size-4 shrink-0 accent-corona`;
