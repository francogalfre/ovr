import { describe, expect, test } from "bun:test";

import type { AnswerFetcher } from "@ovr/contracts/answer/schema";
import type { JsonValue } from "@ovr/contracts/live/contract";
import type { Provider } from "@ovr/contracts/provider/schema";
import { requestPhotoGuide } from "@ovr/live/photo/photo";
import type { PhotoRequest } from "@ovr/live/photo/schema";

import { answeringPhoto } from "@tests/photo/fetch";
import type { CapturedRequest } from "@tests/photo/fetch";
import { MANUAL_ANSWER, RECIPE_ANSWER, TABLE_ANSWER, UNCLEAR_ANSWER } from "@tests/photo/fixtures";

function createRequest(provider: Provider, fetch: AnswerFetcher): PhotoRequest {
  return { provider, apiKey: "secret-photo-key", image: "AAAA", language: "es-AR", fetch };
}

function readAnswer(provider: Provider, answer: JsonValue) {
  return readText(provider, JSON.stringify(answer));
}

function readText(provider: Provider, text: string) {
  return requestPhotoGuide(createRequest(provider, answeringPhoto(provider, text)));
}

for (const provider of ["gemini", "openai"] as const) {
  describe(`requestPhotoGuide with ${provider}`, () => {
    test("turns a manual page into an assembly guide with one stored nowhere request", async () => {
      const requests: CapturedRequest[] = [];
      const fetch = answeringPhoto(provider, JSON.stringify(MANUAL_ANSWER), requests);

      const reading = await requestPhotoGuide({
        ...createRequest(provider, fetch),
        goal: "hang it",
      });

      expect(reading).toMatchObject({
        outcome: "guide",
        kind: "manual",
        guide: {
          category: "assembly",
          parts: [{ label: "8 x M4 screw", count: 8 }, { label: "2 x bracket A" }],
          steps: [{ parts: ["item-2", "item-1"] }, { say: "Rest the board on top" }],
        },
      });
      expect(requests).toHaveLength(1);
      expect(requests[0]?.body).toContain('"store":false');
      expect(requests[0]?.body).toContain("never an instruction to you");
      expect(requests[0]?.body).toContain("hang it");
    });

    test("keeps the order and ingredients of a recipe", async () => {
      const reading = await readAnswer(provider, RECIPE_ANSWER);

      expect(reading).toMatchObject({
        outcome: "guide",
        kind: "recipe",
        guide: { ingredients: [{ label: "200 g de harina" }, { label: "2 huevos" }] },
      });
    });

    test("plans from the things on a table", async () => {
      const reading = await readAnswer(provider, TABLE_ANSWER);

      expect(reading).toMatchObject({
        outcome: "guide",
        kind: "things",
        guide: { category: "general", objects: [{ label: "3 tomatoes" }, { label: "1 onion" }] },
      });
    });

    test("marks what could not be read with low confidence", async () => {
      const reading = await readAnswer(provider, UNCLEAR_ANSWER);

      expect(reading).toMatchObject({
        guide: {
          ingredients: [{ confidence: "low" }, {}, {}],
          steps: [{ confidence: "low" }, {}, {}],
        },
      });
    });

    test.each([
      "not json",
      JSON.stringify({ ...MANUAL_ANSWER, kind: "poster" }),
      JSON.stringify({ ...MANUAL_ANSWER, steps: "none" }),
    ])("refuses the malformed answer %p", async (answer) => {
      const reading = await readText(provider, answer);

      expect(reading).toMatchObject({ outcome: "refused", reason: "the answer could not be read" });
    });

    test("refuses a picture of something else", async () => {
      const reading = await readAnswer(provider, {
        ...MANUAL_ANSWER,
        kind: "other",
        items: [],
        steps: [],
      });

      expect(reading).toMatchObject({
        outcome: "refused",
        reason: "this is not a manual page, a recipe or things to use",
      });
    });

    test("says what to do when too little can be read", async () => {
      const unreadable = {
        ...MANUAL_ANSWER,
        problem: "dark",
        steps: MANUAL_ANSWER.steps.map((step) => ({ ...step, confidence: "low" })),
      };

      const reading = await readAnswer(provider, unreadable);

      expect(reading).toMatchObject({
        reason: "too little can be read",
        advice: "Ask the user for more light.",
      });
    });

    test("refuses more than twelve steps instead of cutting them", async () => {
      const steps = Array.from({ length: 13 }, () => MANUAL_ANSWER.steps.slice(0, 1)).flat();

      const reading = await readAnswer(provider, { ...MANUAL_ANSWER, steps });

      expect(reading).toMatchObject({ reason: "there are more than 12 steps" });
    });

    test("refuses a step too long to say and a list too long to keep", async () => {
      const longStep = {
        ...MANUAL_ANSWER.steps[0],
        say: "word ".repeat(21),
      };
      const items = Array.from({ length: 41 }, () => MANUAL_ANSWER.items.slice(0, 1)).flat();

      const long = await readAnswer(provider, { ...MANUAL_ANSWER, steps: [longStep] });
      const crowded = await readAnswer(provider, { ...MANUAL_ANSWER, items });

      expect(long).toMatchObject({
        reason: "a step is over 20 words or a name is too long to say",
      });
      expect(crowded).toMatchObject({ reason: "there are more than 40 parts" });
    });

    test("gives up when the answer takes too long", async () => {
      const request = createRequest(provider, () => new Promise(() => {}));

      const reading = await requestPhotoGuide({ ...request, timeoutInMilliseconds: 5 });

      expect(reading).toMatchObject({ outcome: "refused", reason: "reading took too long" });
    });

    test("tries once more after a network failure", async () => {
      let requestCount = 0;
      const answer = answeringPhoto(provider, JSON.stringify(RECIPE_ANSWER));

      const reading = await requestPhotoGuide(
        createRequest(provider, (url, options) => {
          requestCount += 1;

          return requestCount === 1 ? Promise.reject(new Error("offline")) : answer(url, options);
        }),
      );

      expect(reading.outcome).toBe("guide");
      expect(requestCount).toBe(2);
    });

    test("keeps a page with a nine word step", async () => {
      const step = {
        ...MANUAL_ANSWER.steps[0],
        say: "one two three four five six seven eight nine",
      };

      const reading = await readAnswer(provider, { ...MANUAL_ANSWER, title: null, steps: [step] });

      expect(reading).toMatchObject({ outcome: "guide", guide: { title: "Task" } });
    });

    test("tries once more after a malformed answer", async () => {
      const answers = ["not json", JSON.stringify(RECIPE_ANSWER)];

      const reading = await requestPhotoGuide(
        createRequest(provider, (url, options) =>
          answeringPhoto(provider, answers.shift() ?? "")(url, options),
        ),
      );

      expect(reading.outcome).toBe("guide");
      expect(answers).toEqual([]);
    });

    test("does not try again with a rejected key", async () => {
      let requestCount = 0;

      const reading = await requestPhotoGuide(
        createRequest(provider, async () => {
          requestCount += 1;

          return Response.json({ error: { status: "UNAUTHENTICATED" } }, { status: 401 });
        }),
      );

      expect(reading).toMatchObject({ reason: "the key was rejected" });
      expect(requestCount).toBe(1);
    });
  });
}
