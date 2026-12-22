import type { JsonObject } from "@ovr/contracts/live/contract";
import { SOLID_COLORS } from "@ovr/contracts/object/scene";

export const SCENE_RESPONSE_NAME = "scene_answer";

const NUMBERS: JsonObject = { type: "array", items: { type: "number" } };

const PIECE_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    solid: { type: "string", enum: ["box", "sphere", "cylinder", "cone", "lathe", "extrude"] },
    position: NUMBERS,
    rotation: NUMBERS,
    size: NUMBERS,
    color: { type: "string", enum: [...SOLID_COLORS] },
    points: { type: "array", items: NUMBERS },
    path: { type: "string" },
    depth: { type: "number" },
  },
  required: ["solid", "position", "rotation", "size", "color", "points", "path", "depth"],
  additionalProperties: false,
};

export const SCENE_RESPONSE_SCHEMA: JsonObject = {
  type: "object",
  properties: {
    objects: {
      type: "array",
      items: {
        type: "object",
        properties: {
          index: { type: "integer" },
          pieces: { type: "array", items: PIECE_RESPONSE_SCHEMA },
        },
        required: ["index", "pieces"],
        additionalProperties: false,
      },
    },
  },
  required: ["objects"],
  additionalProperties: false,
};
