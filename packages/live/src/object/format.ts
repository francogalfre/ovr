import type { JsonObject } from "@ovr/contracts/live/contract";
import { SOLID_MATERIALS } from "@ovr/contracts/object/scene";

export const SCENE_RESPONSE_NAME = "scene_answer";

export const SOLID_KINDS = [
  "box",
  "sphere",
  "cylinder",
  "cone",
  "capsule",
  "torus",
  "tube",
  "curve",
  "lathe",
  "extrude",
] as const;

const NUMBERS: JsonObject = { type: "array", items: { type: "number" } };

const COPY_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    kind: { type: "string", enum: ["grid", "circle", "mirror"] },
    count: NUMBERS,
    step: NUMBERS,
    radius: { type: "number" },
    axis: { type: "string", enum: ["x", "y", "z"] },
  },
  required: ["kind", "count", "step", "radius", "axis"],
  additionalProperties: false,
};

const PIECE_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    solid: { type: "string", enum: [...SOLID_KINDS] },
    position: NUMBERS,
    rotation: NUMBERS,
    size: NUMBERS,
    color: { type: "string" },
    material: { type: "string", enum: [...SOLID_MATERIALS] },
    points: { type: "array", items: NUMBERS },
    path: { type: "string" },
    copies: { type: "array", items: COPY_RESPONSE_SCHEMA },
  },
  required: [
    "solid",
    "position",
    "rotation",
    "size",
    "color",
    "material",
    "points",
    "path",
    "copies",
  ],
  additionalProperties: false,
};

export const SCENE_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: { pieces: { type: "array", items: PIECE_RESPONSE_SCHEMA } },
  required: ["pieces"],
  additionalProperties: false,
};
