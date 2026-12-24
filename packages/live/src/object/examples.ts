const PLAIN_FIELDS = { rotation: [0, 0, 0], points: [], path: "", copies: [] };

const NO_STEP = { count: [], step: [], radius: 0, axis: "x" };

export const MUG_EXAMPLE = {
  pieces: [
    {
      ...PLAIN_FIELDS,
      solid: "lathe",
      position: [-6, 0, 0],
      size: [],
      color: "#d9432f",
      material: "plastic",
      points: [
        [0, -30],
        [24, -30],
        [27, -24],
        [27, 30],
        [24, 30],
        [23, -24],
        [0, -24],
      ],
    },
    {
      ...PLAIN_FIELDS,
      solid: "torus",
      position: [22, 0, 0],
      rotation: [0, 0, -90],
      size: [32, 7, 180],
      color: "#d9432f",
      material: "plastic",
    },
    {
      ...PLAIN_FIELDS,
      solid: "cylinder",
      position: [-6, 22, 0],
      size: [46, 1, 46],
      color: "#3a2417",
      material: "glass",
    },
  ],
};

export const CAR_EXAMPLE = {
  pieces: [
    {
      ...PLAIN_FIELDS,
      solid: "box",
      position: [0, -6, 0],
      size: [92, 18, 42, 7],
      color: "#2f6fd6",
      material: "metal",
    },
    {
      ...PLAIN_FIELDS,
      solid: "extrude",
      position: [-6, 11, 0],
      size: [56, 18, 38, 2],
      color: "#9fc4e8",
      material: "glass",
      path: "M0 100 L22 8 Q28 0 40 0 L66 0 Q76 0 82 10 L100 100 Z",
    },
    {
      ...PLAIN_FIELDS,
      solid: "cylinder",
      position: [29, -16, 21],
      rotation: [90, 0, 0],
      size: [22, 9, 22],
      color: "#17181b",
      material: "rubber",
      copies: [
        { ...NO_STEP, kind: "mirror" },
        { ...NO_STEP, kind: "mirror", axis: "z" },
      ],
    },
    {
      ...PLAIN_FIELDS,
      solid: "cylinder",
      position: [29, -16, 26],
      rotation: [90, 0, 0],
      size: [11, 1.5, 11],
      color: "#c9ccd2",
      material: "metal",
      copies: [
        { ...NO_STEP, kind: "mirror" },
        { ...NO_STEP, kind: "mirror", axis: "z" },
      ],
    },
    {
      ...PLAIN_FIELDS,
      solid: "sphere",
      position: [45, -4, 13],
      size: [4, 7, 9],
      color: "#fff3b0",
      material: "screen",
      copies: [{ ...NO_STEP, kind: "mirror", axis: "z" }],
    },
  ],
};
