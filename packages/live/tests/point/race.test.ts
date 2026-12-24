import { describe, expect, test } from "bun:test";

import { GEMINI_ANSWER_MODEL, GEMINI_POINTING_MODEL } from "@ovr/gemini/limits";

import {
  createPointingRace,
  FIRST_MODEL_PAUSE_IN_MILLISECONDS,
  SECOND_MODEL_DELAY_IN_MILLISECONDS,
} from "@ovr/live/point/race";
import { createFakeRaceClock, createHeldModels } from "@tests/point/clock";
import type { HeldModels } from "@tests/point/clock";

const RATE_LIMITED = "Gemini answer request failed (rate_limited, status 429)";

const REJECTED_KEY = "Gemini rejected the API key (invalid_api_key, status 401)";

function start(reserveExtraRequest?: () => boolean) {
  const clock = createFakeRaceClock();
  const race = createPointingRace(clock);
  const models = createHeldModels();
  const ask = (held: HeldModels = models) =>
    race({ apiKey: "key", reserveExtraRequest, attempt: held.attempt });

  return { clock, models, ask };
}

function settle(): Promise<void> {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}

describe("createPointingRace", () => {
  test("starts the second model only after the delay", async () => {
    const { clock, models, ask } = start();

    void ask();
    clock.advance(SECOND_MODEL_DELAY_IN_MILLISECONDS - 1);
    expect(models.attempts.map((held) => held.quality)).toEqual(["pointing"]);

    clock.advance(1);
    expect(models.attempts.map((held) => held.quality)).toEqual(["pointing", "fast"]);
  });

  test("starts the second model as soon as the first fails", async () => {
    const { models, ask } = start();
    const outcome = ask();

    models.attempts[0]?.fail("Gemini answer request failed (status 503)");
    await settle();
    models.attempts[1]?.answer("second");

    expect(await outcome).toMatchObject({
      answer: "second",
      model: GEMINI_ANSWER_MODEL,
      hasStartedSecondModel: true,
    });
  });

  test("keeps the first good answer, aborts the other and ignores it", async () => {
    const { clock, models, ask } = start();
    const outcome = ask();

    clock.advance(SECOND_MODEL_DELAY_IN_MILLISECONDS);
    models.attempts[0]?.answer("first");
    models.attempts[1]?.answer("late");

    expect(await outcome).toEqual({
      answer: "first",
      model: GEMINI_POINTING_MODEL,
      hasStartedSecondModel: true,
      seconds: 2.5,
    });
    expect(models.attempts[1]?.signal.aborted).toBe(true);
    expect(models.attempts[0]?.signal.aborted).toBe(false);
  });

  test("waits for the second model when the first fails after it started", async () => {
    const { clock, models, ask } = start();
    const outcome = ask();

    clock.advance(SECOND_MODEL_DELAY_IN_MILLISECONDS);
    models.attempts[0]?.fail("Gemini answer request failed (status 500)");
    models.attempts[1]?.answer("second");

    expect(await outcome).toMatchObject({ answer: "second" });
  });

  test("fails with the last failure when both models fail", async () => {
    const { models, ask } = start();
    const outcome = ask();

    models.attempts[0]?.fail("first failed");
    await settle();
    models.attempts[1]?.fail("second failed");

    expect(outcome).rejects.toThrow("second failed");
  });

  test("never starts the second model for a rejected key", async () => {
    const { clock, models, ask } = start();
    const outcome = ask();

    models.attempts[0]?.fail(REJECTED_KEY);

    await expect(outcome).rejects.toThrow("invalid_api_key");
    clock.advance(SECOND_MODEL_DELAY_IN_MILLISECONDS);
    expect(models.attempts).toHaveLength(1);
  });

  test("skips the first model for one minute after a rate limit", async () => {
    const { clock, models, ask } = start();
    const outcome = ask();

    models.attempts[0]?.fail(RATE_LIMITED);
    await settle();
    models.attempts[1]?.answer("second");
    await outcome;

    const paused = createHeldModels();

    void ask(paused);
    expect(paused.attempts.map((held) => held.quality)).toEqual(["fast"]);

    clock.advance(FIRST_MODEL_PAUSE_IN_MILLISECONDS);

    const later = createHeldModels();

    void ask(later);
    expect(later.attempts.map((held) => held.quality)).toEqual(["pointing"]);
  });

  test("does not start a second request the caller cannot pay for", async () => {
    const { clock, models, ask } = start(() => false);
    const outcome = ask();

    clock.advance(SECOND_MODEL_DELAY_IN_MILLISECONDS);
    expect(models.attempts).toHaveLength(1);

    models.attempts[0]?.fail("first failed");

    await expect(outcome).rejects.toThrow("first failed");
  });
});
