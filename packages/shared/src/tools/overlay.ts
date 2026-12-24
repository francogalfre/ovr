import type { LiveToolDefinition } from "@ovr/contracts/live/contract";
import { FIGURE_COLORS } from "@ovr/contracts/overlay/figures";
import {
  MAXIMUM_FIGURE_COUNT,
  MAXIMUM_OVERLAY_ITEM_COUNT,
  MAXIMUM_PATH_POINT_COUNT,
  MINIMUM_OVERLAY_ITEM_COUNT,
  NORMALIZED_COORDINATE_MAXIMUM,
} from "@ovr/contracts/overlay/limits";

const POINT_PARAMETERS = {
  type: "object",
  properties: {
    x: {
      type: "number",
      minimum: 0,
      maximum: NORMALIZED_COORDINATE_MAXIMUM,
      description: "Horizontal position from 0 to 1000",
    },
    y: {
      type: "number",
      minimum: 0,
      maximum: NORMALIZED_COORDINATE_MAXIMUM,
      description: "Vertical position from 0 to 1000",
    },
  },
  required: ["x", "y"],
};

export const OVERLAY_TOOL_NAME = "overlay";

export const OVERLAY_TOOL_DEFINITION: LiveToolDefinition = {
  name: OVERLAY_TOOL_NAME,
  description:
    "Draw on the camera image. Use items only for objects the camera sees, with short visual targets such as 'the short screw' or 'the left panel'. box puts four corners around an object and is the default way to mark it, also to answer what is this or which one. arrow points at a small thing, such as a key or a button, with only target, or shows a movement from target to to. ring only for a tiny round part or when the user asks for a circle. outline only when the user asks for the contour, outline or silhouette. label writes text. To point at something the camera sees use an arrow item, never a line. Use shapes only for plain geometry in 0 to 1000 coordinates: path, circle, line and text figures, or the ready-made smiley, checkmark, cross, star and underline figures. For objects, animals or scenes from an idea that the camera does not show, use the sketch tool instead. For diagrams use the diagram tool. Examples: a box on the mouse, an arrow at the Enter key, a smiley at 500,500. Use one item per mark. Call it once for each request: a new mark on an already marked thing replaces it, and targets in stillLooking appear by themselves.",
  parameters: {
    type: "object",
    properties: {
      keep: {
        type: "boolean",
        description:
          "Set to true only when the user asks to keep the marks. They stay until clear instead of fading after 30 seconds.",
      },
      items: {
        type: "array",
        minItems: MINIMUM_OVERLAY_ITEM_COUNT,
        maxItems: MAXIMUM_OVERLAY_ITEM_COUNT,
        items: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: ["box", "arrow", "ring", "outline", "label"],
              description:
                "box marks an object with four corners (default), arrow points at a small thing or shows a movement, ring circles a tiny round part or when asked for a circle, outline traces the contour only when asked for it, label writes text",
            },
            target: {
              type: "string",
              description: "Short visual target, such as 'the short screw'",
            },
            to: {
              type: "string",
              description:
                "Only for an arrow that shows a movement: the short visual target it goes to. Leave it out to point at target",
            },
            text: {
              type: "string",
              description:
                "Short text shown. Required for a label, optional for a box or an outline",
            },
            style: {
              type: "string",
              enum: ["normal", "error"],
              description: "Use error to mark a problem",
            },
            color: {
              type: "string",
              enum: [...FIGURE_COLORS],
              description:
                "Ink for this mark, only when the user asks for a color. Without it each object gets its own",
            },
          },
          required: ["kind", "target"],
        },
      },
      ["shapes"]: {
        type: "array",
        minItems: 1,
        maxItems: MAXIMUM_FIGURE_COUNT,
        description:
          "Freeform figures in 0 to 1000 coordinates. Combine primitives and composites in one call.",
        items: {
          type: "object",
          properties: {
            kind: {
              type: "string",
              enum: [
                "path",
                "circle",
                "line",
                "text",
                "smiley",
                "checkmark",
                "cross",
                "star",
                "underline",
              ],
              description:
                "path draws through points, circle and line draw geometry, text writes words, composites draw ready-made figures",
            },
            points: {
              type: "array",
              minItems: 2,
              maxItems: MAXIMUM_PATH_POINT_COUNT,
              items: POINT_PARAMETERS,
              description: "Points for a path, from 0 to 1000",
            },
            closed: {
              type: "boolean",
              description: "Close a path back to its first point",
            },
            smooth: {
              type: "boolean",
              description: "Smooth a path through its points",
            },
            arrow: {
              type: "boolean",
              description: "Put an arrow head on the last point of a line or a path",
            },
            center: {
              ...POINT_PARAMETERS,
              description: "Center of a circle, from 0 to 1000",
            },
            radius: {
              type: "number",
              minimum: 5,
              maximum: NORMALIZED_COORDINATE_MAXIMUM,
              description: "Radius of a circle in normalized units",
            },
            from: {
              ...POINT_PARAMETERS,
              description: "Start point of a line, from 0 to 1000",
            },
            to: {
              ...POINT_PARAMETERS,
              description: "End point of a line, from 0 to 1000",
            },
            at: {
              ...POINT_PARAMETERS,
              description: "Position of text or a composite, from 0 to 1000",
            },
            text: {
              type: "string",
              description: "Words a text figure writes",
            },
            size: {
              type: "number",
              minimum: 10,
              maximum: NORMALIZED_COORDINATE_MAXIMUM,
              description: "Radius of a composite in normalized units",
            },
            textSize: {
              type: "string",
              enum: ["small", "medium", "large"],
              description: "Size of a text figure",
            },
            color: {
              type: "string",
              enum: [...FIGURE_COLORS],
              description: "Mark color, white by default",
            },
            width: {
              type: "string",
              enum: ["thin", "medium", "thick"],
              description: "Stroke width",
            },
            label: {
              type: "string",
              description: "Optional short label next to the figure",
            },
          },
          required: ["kind"],
        },
      },
    },
  },
};
