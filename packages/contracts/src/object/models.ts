export const OBJECT_MODELS = {
  "🍅": "food/tomato",
  "🧅": "food/onion",
  "🥕": "food/carrot",
  "🥑": "food/avocado",
  "🍎": "food/apple",
  "🍌": "food/banana",
  "🍋": "food/lemon",
  "🍊": "food/orange",
  "🍐": "food/pear",
  "🍇": "food/grapes",
  "🍓": "food/strawberry",
  "🍒": "food/cherries",
  "🍉": "food/watermelon",
  "🍍": "food/pineapple",
  "🥥": "food/coconut",
  "🥦": "food/broccoli",
  "🥬": "food/cabbage",
  "🍄": "food/mushroom",
  "🌽": "food/corn",
  "🫑": "food/paprika",
  "🍆": "food/eggplant",
  "🎃": "food/pumpkin",
  "🥚": "food/egg",
  "🧀": "food/cheese",
  "🍞": "food/loaf",
  "🥖": "food/baguette",
  "🥐": "food/croissant",
  "🥓": "food/bacon",
  "🥩": "food/steak",
  "🐟": "food/fish",
  "🌭": "food/hotdog",
  "🧂": "food/salt",
  "🍯": "food/honey",
  "🥫": "food/can",
  "🫗": "food/oil",
  "🥛": "food/carton",
  "☕": "food/coffee",
  "🔪": "food/knife",
  "🥄": "food/spoon",
  "🍴": "food/fork",
  "🍳": "food/pan",
  "🍲": "food/stew",
  "🥣": "food/bowl",
  "🍽": "food/plate",
  "🔨": "tools/hammer",
  "🪓": "tools/axe",
  "🪏": "tools/shovel",
  "⛏": "tools/pickaxe",
  "🪣": "tools/bucket",
} as const;

const MODELS_BY_EMOJI = new Map<string, string>(Object.entries(OBJECT_MODELS));

const EMOJI_STYLE_PATTERN = /\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu;

export function findObjectModel(emoji: string | undefined): string | null {
  const plainEmoji = (emoji ?? "").replaceAll(EMOJI_STYLE_PATTERN, "").trim();

  return MODELS_BY_EMOJI.get(plainEmoji) ?? null;
}
