import { describe, expect, test } from "bun:test";

import type { PointFound } from "@ovr/contracts/point/schema";
import { createKeyStore } from "@ovr/copilot/key/store";
import { endSearchWhenMemoryIsErased, resetSearchWhenKeyChanges } from "@ovr/copilot/find/owner";
import { createSearchStore } from "@ovr/copilot/find/store";
import { EMPTY_SNAPSHOT } from "@ovr/copilot/memory/snapshot";
import { hasViewChanged } from "@ovr/copilot/find/view";
import {
  createFindHarness,
  createScene,
  createSceneWithSmallThing,
  seen,
} from "@ovr/copilot/tests/find/fakes";

type Harness = ReturnType<typeof createFindHarness>;

const LOOK_AT_KEYS = { answer: Promise.resolve({ kind: "failure", message: "" } as const) };

function panEveryTick(world: Harness["world"]): void {
  let offset = 0;

  world.onTick = () => {
    offset += 40;
  };
  world.frame = () => createScene(offset);
}

async function findTimes(harness: Harness, count: number): Promise<void> {
  if (count > 0) {
    await harness.find();
    await findTimes(harness, count - 1);
  }
}

describe("small changes", () => {
  test("notices a small thing placed into a still view", () => {
    expect(hasViewChanged(createScene(), createScene())).toBe(false);
    expect(hasViewChanged(createScene(), createSceneWithSmallThing())).toBe(true);
  });

  test("asks again as soon as a small thing shows up", async () => {
    const harness = createFindHarness();
    harness.world.frame = () =>
      harness.world.now < 2000 ? createScene() : createSceneWithSmallThing();

    await harness.find();

    expect(harness.world.sentAt).toEqual([0, 2000, 7000]);
  });
});

describe("request budget", () => {
  test.each([
    ["gone or unsure", [seen("keys", 0.4)]],
    ["found nothing", []],
    ["unmarked", [seen("keys")]],
  ])("caps the requests of repeated calls that end %s", async (_name, found: PointFound[]) => {
    const harness = createFindHarness();
    let offset = 0;
    harness.world.frame = () => createScene(offset);
    harness.world.answer = async () => {
      offset += 5000;

      return found;
    };

    await findTimes(harness, 30);

    const inFirstWindow = harness.world.sentAt.filter((sentAt) => sentAt < 30_000);
    const gaps = harness.world.sentAt.slice(1).map((sentAt, index) => {
      return sentAt - (harness.world.sentAt[index] ?? 0);
    });
    expect(inFirstWindow.length).toBeLessThanOrEqual(15);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(1200);
  });

  test("does not send the same still view again for five seconds across calls", async () => {
    const harness = createFindHarness();
    harness.world.answer = async () => [seen("keys", 0.4)];

    await findTimes(harness, 3);

    expect(harness.world.sentAt).toEqual([0, 5000, 10_000]);
  });

  test("gives an honest reason at the cap and frees it for a later search", async () => {
    const harness = createFindHarness();
    panEveryTick(harness.world);
    await findTimes(harness, 2);

    const limited = await harness.find();
    harness.world.now += 30_000;
    const sentBefore = harness.world.sentAt.length;
    await harness.find("wallet");

    expect(limited).toMatchObject({
      search: "stopped at the limit",
      reason: "too many looks in the last half minute",
      advice: "Stop searching. Ask the user where it might be.",
    });
    expect(sentBefore).toBe(15);
    expect(harness.world.sentAt.length).toBeGreaterThan(sentBefore);
  });
});

describe("requests of two calls", () => {
  test("the newer call waits for the request in flight", async () => {
    const harness = createFindHarness();
    const slow = Promise.withResolvers<PointFound[]>();
    harness.world.answer = () => slow.promise;
    harness.world.frame = () => createScene(harness.world.now);

    const older = harness.find();
    const newer = harness.find("wallet");
    await older;
    const sentWhileWaiting = harness.world.sentAt.length;
    slow.resolve([]);
    await newer;

    expect(sentWhileWaiting).toBe(1);
  });

  test("a rate limit seen by the older request stops the newer call", async () => {
    const harness = createFindHarness();
    const slow = Promise.withResolvers<PointFound[]>();
    harness.world.answer = () => slow.promise;
    harness.world.onTick = () => {
      if (harness.world.now >= 2000) {
        slow.reject(new Error("Gemini rate limit reached (rate_limited, status 429)"));
      }
    };

    void harness.find();
    const output = await harness.find("wallet");

    expect(output).toMatchObject({ search: "failed", reason: "rate limit reached" });
    expect(harness.world.sentAt.length).toBe(1);
  });
});

function createStoreWithView() {
  const searchStore = createSearchStore();
  searchStore.trackRequest({
    key: "keys",
    frame: createScene(),
    nowInMilliseconds: 0,
    ...LOOK_AT_KEYS,
  });

  return searchStore;
}

describe("a key change", () => {
  test("ignores a late failure of a request sent with the old key", async () => {
    const searchStore = createSearchStore();
    const old = Promise.withResolvers<{ kind: "failure"; message: string }>();
    searchStore.trackRequest({
      key: "keys",
      frame: createScene(),
      nowInMilliseconds: 0,
      answer: old.promise,
    });

    searchStore.reset();
    old.resolve({ kind: "failure", message: "rejected (invalid_api_key, status 400)" });
    await old.promise;

    expect(searchStore.readFailure().count).toBe(0);
    expect(searchStore.isRequestInFlight()).toBe(false);
  });
});

describe("delete everything", () => {
  test("ends the running search and drops the view", () => {
    const searchStore = createSearchStore();
    const listeners: (() => void)[] = [];
    let isErasing = false;
    endSearchWhenMemoryIsErased(searchStore, {
      getSnapshot: () => ({ ...EMPTY_SNAPSHOT, isErasing }),
      subscribe: (listener) => {
        listeners.push(listener);

        return () => {};
      },
    });
    const isLatest = searchStore.begin();
    searchStore.trackRequest({
      key: "keys",
      frame: createScene(),
      nowInMilliseconds: 0,
      ...LOOK_AT_KEYS,
    });

    isErasing = true;
    listeners[0]?.();

    expect(isLatest()).toBe(false);
    expect(searchStore.readAskedFrame("keys", 0)).toBeNull();
  });
});

describe("remembered view", () => {
  test("is dropped once the same still view may be sent again", () => {
    const drops: (() => void)[] = [];
    const searchStore = createSearchStore((drop) => drops.push(drop));
    searchStore.trackRequest({
      key: "keys",
      frame: createScene(),
      nowInMilliseconds: 0,
      ...LOOK_AT_KEYS,
    });

    drops[0]?.();

    expect(searchStore.readAskedFrame("keys", 0)).toBeNull();
  });

  test("is dropped on demand", () => {
    const searchStore = createStoreWithView();

    searchStore.forgetView();

    expect(searchStore.readAskedFrame("keys", 0)).toBeNull();
  });

  test("is dropped when the key is forgotten", () => {
    const searchStore = createStoreWithView();
    const keyStore = createKeyStore();
    keyStore.saveKey({
      provider: "gemini",
      apiKey: "AIzaSyA-abcdefghijklmnopqrstuvwxyz01234",
      shouldRemember: false,
    });
    resetSearchWhenKeyChanges(searchStore, keyStore);

    keyStore.forgetKey();

    expect(searchStore.readAskedFrame("keys", 0)).toBeNull();
    expect(searchStore.countRecentRequests(0)).toBe(0);
  });
});

describe("second pointing request", () => {
  test("counts its requests against the caps of the search and the window", async () => {
    const reserved: boolean[] = [];
    let offset = 0;
    const harness = createFindHarness({
      findPoints: async ({ reserveExtraRequest }) => {
        reserved.push(reserveExtraRequest?.() ?? true);
        offset += 5000;

        return { found: [] };
      },
    });
    harness.world.frame = () => createScene(offset);

    await findTimes(harness, 30);

    const asked = harness.world.sentAt.filter((sentAt) => sentAt < 30_000).length;
    const granted = reserved.slice(0, asked).filter(Boolean).length;

    expect(asked + granted).toBeLessThanOrEqual(15);
    expect(granted).toBeGreaterThan(0);
  });
});
