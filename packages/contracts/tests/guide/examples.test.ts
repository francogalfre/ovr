import { describe, expect, test } from "bun:test";

import furniture from "@ovr/contracts/guide/examples/furniture";
import salad from "@ovr/contracts/guide/examples/salad";
import search from "@ovr/contracts/guide/examples/search";
import smiley from "@ovr/contracts/guide/examples/smiley";
import { MAXIMUM_SAY_WORDS } from "@ovr/contracts/guide/limits";
import { GuideSchema } from "@ovr/contracts/guide/schema";

const EXAMPLES = { furniture, salad, search, smiley };

describe("guide examples", () => {
  for (const [name, example] of Object.entries(EXAMPLES)) {
    test(`${name} validates against the schema`, () => {
      expect(GuideSchema.safeParse(example).error).toBeUndefined();
    });

    test(`${name} keeps every say line short`, () => {
      const lines = example.steps.flatMap((step) => [step, ...step.errors].map(({ say }) => say));

      for (const line of lines) {
        expect(line.split(" ").length).toBeLessThanOrEqual(MAXIMUM_SAY_WORDS);
      }
    });
  }
});
