import { describe, expect, test } from "bun:test";

import { raceRequests, SECOND_REQUEST_DELAY_IN_MILLISECONDS } from "@ovr/live/point/race";
import { createFakeRaceClock, createHeldModels } from "@tests/point/clock";

const RATE_LIMITED = "Gemini answer request failed (rate_limited, status 429)";

const REJECTED_KEY = "Gemini rejected the API key (invalid_api_key, status 401)";

const OVERLOADED = "Gemini answer request failed (status 503)";

function start(reserveExtraRequest?: () => boolean) {
  const clock = createFakeRaceClock();
  const models = createHeldModels();
  const outcome = raceRequests({ reserveExtraRequest, attempt: models.attempt }, clock);

  return { clock, models, outcome };
}

describe("raceRequests", () => {
  test("sends the second request only after the delay", () => {
    const { clock, models } = start();

    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS - 1);
    expect(models.attempts).toHaveLength(1);

    clock.advance(1);
    expect(models.attempts).toHaveLength(2);
  });

  test("sends the second request as soon as the first fails", async () => {
    const { models, outcome } = start();

    models.attempts[0]?.fail(OVERLOADED);
    await Bun.sleep(1);
    models.attempts[1]?.answer("second");

    expect(await outcome).toMatchObject({ answer: "second", hasStartedSecondRequest: true });
  });

  test("keeps the first good answer, aborts the other and ignores it", async () => {
    const { clock, models, outcome } = start();

    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS);
    models.attempts[0]?.answer("first");
    models.attempts[1]?.answer("late");

    expect(await outcome).toEqual({
      answer: "first",
      hasStartedSecondRequest: true,
      seconds: 2.5,
    });
    expect(models.attempts[1]?.signal.aborted).toBe(true);
    expect(models.attempts[0]?.signal.aborted).toBe(false);
  });

  test("waits for the second when the first fails after it was sent", async () => {
    const { clock, models, outcome } = start();

    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS);
    models.attempts[0]?.fail(OVERLOADED);
    models.attempts[1]?.answer("second");

    expect(await outcome).toMatchObject({ answer: "second" });
  });

  test("fails with the last failure when both fail, without a third request", async () => {
    const { models, outcome } = start();

    models.attempts[0]?.fail("first failed");
    await Bun.sleep(1);
    models.attempts[1]?.fail("second failed");

    await expect(outcome).rejects.toThrow("second failed");
    expect(models.attempts).toHaveLength(2);
  });

  test.each([REJECTED_KEY, RATE_LIMITED])("sends nothing more after %s", async (message) => {
    const { clock, models, outcome } = start();

    models.attempts[0]?.fail(message);

    await expect(outcome).rejects.toThrow(message);
    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS);
    expect(models.attempts).toHaveLength(1);
  });

  test("reports the rate limit when the second request also fails", async () => {
    const { clock, models, outcome } = start();

    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS);
    models.attempts[1]?.fail(RATE_LIMITED);
    await Bun.sleep(1);
    models.attempts[0]?.fail(OVERLOADED);

    await expect(outcome).rejects.toThrow("rate_limited");
  });

  test("does not send a second request the caller cannot pay for", async () => {
    const { clock, models, outcome } = start(() => false);

    clock.advance(SECOND_REQUEST_DELAY_IN_MILLISECONDS);
    expect(models.attempts).toHaveLength(1);

    models.attempts[0]?.fail("first failed");

    await expect(outcome).rejects.toThrow("first failed");
  });
});
