import { z } from "zod";

import { SVG_PATH_DATA_PATTERN } from "@ovr/contracts/sketch/schema";

const PathSchema = z.string().regex(SVG_PATH_DATA_PATTERN);

export const PictureLibrarySchema = z.object({
  pictures: z.record(
    z.string(),
    z.object({ lines: z.array(PathSchema), fills: z.array(PathSchema).default([]) }),
  ),
});

export type PictureLibrary = z.infer<typeof PictureLibrarySchema>["pictures"];

export type PictureLibraryLoader = () => Promise<PictureLibrary>;
