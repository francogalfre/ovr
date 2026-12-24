import {
  DIRECTIONS,
  FACINGS,
  GRIPS,
  HAND_ORDERS,
  HAND_SIDES,
  MAXIMUM_HAND_COUNT,
  MOVEMENTS,
} from "@ovr/contracts/hands/limits";
import type { LiveToolDefinition } from "@ovr/contracts/live/contract";

export const HANDS_TOOL_NAME = "hands";

export const HANDS_TOOL_DEFINITION: LiveToolDefinition = {
  name: HANDS_TOOL_NAME,
  description:
    "Show translucent hands over a real thing, looping a physical action while you explain it aloud. Use it when the user asks how to do something with their hands. Only target and movement are required; send direction for turns.",
  parameters: {
    type: "object",
    properties: {
      hands: {
        type: "array",
        minItems: 1,
        maxItems: MAXIMUM_HAND_COUNT,
        items: {
          type: "object",
          properties: {
            target: {
              type: "string",
              description: "The thing the camera sees that this hand acts on",
            },
            movement: { type: "string", enum: [...MOVEMENTS] },
            direction: {
              type: "string",
              enum: [...DIRECTIONS],
              description: "For turn, screw and stir use clockwise or counterclockwise",
            },
            hand: { type: "string", enum: [...HAND_SIDES], description: "right by default" },
            grip: { type: "string", enum: [...GRIPS] },
            turns: { type: "integer", description: "Repetitions, 1 to 3" },
            distance: { type: "number", description: "How far, in widths of the target" },
            facing: {
              type: "string",
              enum: [...FACINGS],
              description: "up if it lies flat",
            },
            centimeters: { type: "number", description: "Real width of the target" },
          },
          required: ["target", "movement"],
        },
      },
      order: { type: "string", enum: [...HAND_ORDERS], description: "together by default" },
    },
    required: ["hands"],
  },
};
