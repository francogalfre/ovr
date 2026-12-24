import { PRESS_CLASS_NAME } from "@ovr/ui/button/classes";

const TOGGLE_CLASS_NAME = `${PRESS_CLASS_NAME} flex size-14 items-center justify-center rounded-full`;

export const PRIMARY_TOGGLE_CLASS_NAME = `${TOGGLE_CLASS_NAME} bg-corona text-umbra hover:bg-corona/85 active:bg-corona/75`;

export const QUIET_TOGGLE_CLASS_NAME = `${TOGGLE_CLASS_NAME} bg-umbra/70 text-corona hover:bg-[color-mix(in_srgb,var(--color-corona)_16%,var(--color-umbra))] active:bg-[color-mix(in_srgb,var(--color-corona)_24%,var(--color-umbra))] disabled:cursor-default disabled:opacity-50 disabled:hover:bg-umbra/70 disabled:active:bg-umbra/70 motion-safe:disabled:active:scale-100`;
