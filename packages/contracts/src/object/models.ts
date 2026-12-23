export const OBJECT_MODELS = {
  tomato: "food/tomato",
  onion: "food/onion",
  carrot: "food/carrot",
  avocado: "food/avocado",
  apple: "food/apple",
  banana: "food/banana",
  lemon: "food/lemon",
  orange: "food/orange",
  pear: "food/pear",
  "bunch of grapes": "food/grapes",
  grapes: "food/grapes",
  strawberry: "food/strawberry",
  cherries: "food/cherries",
  watermelon: "food/watermelon",
  pineapple: "food/pineapple",
  coconut: "food/coconut",
  broccoli: "food/broccoli",
  cabbage: "food/cabbage",
  mushroom: "food/mushroom",
  corn: "food/corn",
  "bell pepper": "food/paprika",
  eggplant: "food/eggplant",
  pumpkin: "food/pumpkin",
  egg: "food/egg",
  cheese: "food/cheese",
  "loaf of bread": "food/loaf",
  baguette: "food/baguette",
  croissant: "food/croissant",
  bacon: "food/bacon",
  steak: "food/steak",
  fish: "food/fish",
  "hot dog": "food/hotdog",
  "jar of honey": "food/honey",
  "tin can": "food/can",
  "oil bottle": "food/oil",
  "milk carton": "food/carton",
  "cup of coffee": "food/coffee",
  knife: "food/knife",
  spoon: "food/spoon",
  fork: "food/fork",
  "frying pan": "food/pan",
  stew: "food/stew",
  bowl: "food/bowl",
  plate: "food/plate",
  hammer: "tools/hammer",
  axe: "tools/axe",
  shovel: "tools/shovel",
  pickaxe: "tools/pickaxe",
  bucket: "tools/bucket",
} as const;

const MODELS_BY_NAME = new Map<string, string>(Object.entries(OBJECT_MODELS));

const ARTICLE_PATTERN = /^(?:a|an|the) /u;

export function findObjectModel(name: string): string | null {
  const plainName = name.trim().toLowerCase().replace(ARTICLE_PATTERN, "");

  return MODELS_BY_NAME.get(plainName) ?? null;
}
