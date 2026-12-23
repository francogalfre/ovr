export const ENGINE_VERSION = "1.0.0";

export const ENGINE_DIRECTORY = `room/${ENGINE_VERSION}`;

export const ENGINE_SCRIPT_PATH = `/${ENGINE_DIRECTORY}/xr.js`;

export const ENGINE_LICENSE_PATH = `/${ENGINE_DIRECTORY}/LICENSE.txt`;

export const ENGINE_NOTICE_PATH = `/${ENGINE_DIRECTORY}/NOTICE.txt`;

export const ENGINE_PACKAGE_NAME = "@8thwall/engine-binary";

export const ENGINE_FILES: ReadonlyMap<string, string> = new Map([
  ["xr.js", "dist/xr.js"],
  ["xr-slam.js", "dist/xr-slam.js"],
  ["LICENSE.txt", "LICENSE"],
  ["NOTICE.txt", "dist/LICENSE"],
]);
