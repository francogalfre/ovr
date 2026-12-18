import { z } from "zod";

const COORDINATE_MINIMUM = 0;
const COORDINATE_MAXIMUM = 1000;
const PHOTO_FILE_NAME_PATTERN = /^[a-z0-9]+\.jpg$/;

const coordinateSchema = z.number().min(COORDINATE_MINIMUM).max(COORDINATE_MAXIMUM);

export const PointingPointSchema = z.tuple([coordinateSchema, coordinateSchema]);

const boxCoordinatesSchema = z.tuple([
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
  coordinateSchema,
]);

type PointingBoxCoordinates = z.infer<typeof boxCoordinatesSchema>;

export const PointingBoxSchema = boxCoordinatesSchema.refine(hasOrderedEdges, {
  message: "box minimum must be below maximum",
});

export type PointingPoint = z.infer<typeof PointingPointSchema>;
export type PointingBox = z.infer<typeof PointingBoxSchema>;

type PointingCaseFields = {
  point: PointingPoint;
  box: PointingBox;
};

export const PointingCaseSchema = z
  .object({
    photo: z.string().regex(PHOTO_FILE_NAME_PATTERN),
    label: z.string().trim().min(1),
    point: PointingPointSchema,
    radius: z.number().positive().max(COORDINATE_MAXIMUM),
    box: PointingBoxSchema,
  })
  .refine(isPointInsideBox, { message: "point must be inside its box" });

export type PointingCase = z.infer<typeof PointingCaseSchema>;

export const PointingCasesSchema = z.array(PointingCaseSchema);

function hasOrderedEdges(box: PointingBoxCoordinates): boolean {
  const [minimumY, minimumX, maximumY, maximumX] = box;

  return minimumY < maximumY && minimumX < maximumX;
}

function isPointInsideBox(pointingCase: PointingCaseFields): boolean {
  const [pointY, pointX] = pointingCase.point;
  const [minimumY, minimumX, maximumY, maximumX] = pointingCase.box;

  return pointY >= minimumY && pointY <= maximumY && pointX >= minimumX && pointX <= maximumX;
}
