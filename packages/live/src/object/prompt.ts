import { MAXIMUM_PIECE_COUNT, SCENE_HALF_SIZE, SOLID_COLORS } from "@ovr/contracts/object/scene";

const EXAMPLE_ANSWER = JSON.stringify({
  objects: [
    {
      index: 0,
      pieces: [
        {
          solid: "cylinder",
          position: [0, -28, 0],
          rotation: [0, 0, 0],
          size: [12, 40, 12],
          color: "yellow",
          points: [],
          path: "",
          depth: 1,
        },
        {
          solid: "cylinder",
          position: [0, 14, 0],
          rotation: [0, 0, 0],
          size: [6, 46, 6],
          color: "gray",
          points: [],
          path: "",
          depth: 1,
        },
        {
          solid: "box",
          position: [0, 40, 0],
          rotation: [0, 0, 0],
          size: [8, 10, 2],
          color: "gray",
          points: [],
          path: "",
          depth: 1,
        },
      ],
    },
  ],
});

export function buildScenePrompt(names: readonly string[]): string {
  return [
    "You model simple low poly objects from a few solids. Build one object for each name below so a person recognizes it at a glance.",
    `Each object fits a cube from -${SCENE_HALF_SIZE} to ${SCENE_HALF_SIZE} on x, y and z. y points up, z points to the viewer. Center it and fill the cube. Pieces must touch each other.`,
    `Use 2 to ${MAXIMUM_PIECE_COUNT} pieces per object, as few as possible. position is the center of a piece, rotation is in degrees, size is [width, height, depth].`,
    "box, sphere, cylinder and cone use size. cylinder and cone stand along y. A hole is shown with a darker piece on the surface.",
    'lathe turns a profile around the y axis: points is a list of [radius, height] from bottom to top, such as a bottle or a bowl. extrude pushes a flat outline: path is SVG path data in a square from 0 0 to 100 100 with y down, centered on position, and depth is its thickness. When a field is unused send [] for points, "" for path and 1 for depth.',
    `Colors: ${SOLID_COLORS.join(", ")}. Use the real colors of the thing.`,
    "Answer with one entry per name, using the number of the name as its index.",
    `Example answer for "a flat screwdriver": ${EXAMPLE_ANSWER}`,
    "Names:",
    ...names.map((name, index) => `${index}. ${name}`),
  ].join("\n");
}
