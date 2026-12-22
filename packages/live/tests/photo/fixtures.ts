export const MANUAL_ANSWER = {
  kind: "manual",
  problem: "none",
  title: "Wall shelf",
  grouped: false,
  items: [
    { name: "8 x M4 screw", count: 8, emoji: "", confidence: "high" },
    { name: "2 x bracket A", count: 2, emoji: "", confidence: "high" },
  ],
  steps: [
    {
      say: "Screw bracket A to the wall",
      success: "Bracket fixed",
      items: [2, 1],
      confidence: "high",
    },
    { say: "Rest the board on top", success: "Board level", items: [], confidence: "high" },
  ],
};

export const RECIPE_ANSWER = {
  kind: "recipe",
  problem: "none",
  title: "Panqueques",
  grouped: false,
  items: [
    { name: "200 g de harina", count: 1, emoji: "🌾", confidence: "high" },
    { name: "2 huevos", count: 2, emoji: "🥚", confidence: "high" },
  ],
  steps: [
    {
      say: "Mezclá la harina y huevos",
      success: "Masa lisa",
      items: [1, 2],
      confidence: "high",
    },
    { say: "Cociná dos minutos por lado", success: "Dorado", items: [], confidence: "high" },
  ],
};

export const TABLE_ANSWER = {
  kind: "things",
  problem: "none",
  title: "Tomato salad",
  grouped: false,
  items: [
    { name: "3 tomatoes", count: 3, emoji: "", confidence: "high" },
    { name: "1 onion", count: 1, emoji: "", confidence: "high" },
  ],
  steps: [
    { say: "Slice the tomatoes", success: "Tomatoes sliced", items: [1], confidence: "high" },
    { say: "Add the onion", success: "Onion on top", items: [2], confidence: "high" },
  ],
};

export const UNCLEAR_ANSWER = {
  ...RECIPE_ANSWER,
  items: [
    { name: "? g de azúcar", count: 1, emoji: "", confidence: "low" },
    ...RECIPE_ANSWER.items,
  ],
  steps: [
    { say: "Horneá el tiempo indicado", success: "Dorado", items: [1], confidence: "low" },
    ...RECIPE_ANSWER.steps,
  ],
};
