import { describe, expect, test } from "bun:test";

import type { Engine } from "@/room/binding";
import { createEngineLoader } from "@/room/loader";
import type { EngineDocument, EngineScript, EngineWindow } from "@/room/schema/camera";

import { createFakeEngine, createRecordingLogger } from "@tests/room/fakes";

type FakeScript = EngineScript & {
  listeners: Map<string, (() => void)[]>;
  isRemoved: boolean;
};

function createFakeScript(): FakeScript {
  const listeners = new Map<string, (() => void)[]>();
  const script: FakeScript = {
    src: "",
    setAttribute: () => {},
    listeners,
    isRemoved: false,
    addEventListener: (eventName, listener) => {
      listeners.set(eventName, [...(listeners.get(eventName) ?? []), listener]);
    },
    removeEventListener: (eventName, listener) => {
      listeners.set(
        eventName,
        (listeners.get(eventName) ?? []).filter((candidate) => candidate !== listener),
      );
    },
    remove: () => {
      script.isRemoved = true;
    },
  };

  return script;
}

function createLoaderHarness(engine?: Engine) {
  const windowListeners = new Map<string, (() => void)[]>();
  const scripts: FakeScript[] = [];
  const timers = new Map<number, () => void>();
  let nextTimerId = 1;
  const counters = { clearedTimeouts: 0 };
  const browserWindow: EngineWindow = {
    addEventListener: (eventName, listener) => {
      windowListeners.set(eventName, [...(windowListeners.get(eventName) ?? []), listener]);
    },
    removeEventListener: (eventName, listener) => {
      windowListeners.set(
        eventName,
        (windowListeners.get(eventName) ?? []).filter((candidate) => candidate !== listener),
      );
    },
    setTimeout: (callback) => {
      const timerId = nextTimerId;
      nextTimerId += 1;
      timers.set(timerId, callback);
      return timerId;
    },
    clearTimeout: (timerId) => {
      counters.clearedTimeouts += 1;
      timers.delete(timerId);
    },
  };

  if (engine !== undefined) {
    browserWindow.XR8 = engine;
  }

  const browserDocument: EngineDocument = {
    createElement: () => {
      const script = createFakeScript();
      scripts.push(script);
      return script;
    },
    head: {
      append: () => {},
    },
  };
  const { logger, events } = createRecordingLogger();
  const load = createEngineLoader(browserWindow, browserDocument, logger);
  const listenerCount = (eventName: string) => windowListeners.get(eventName)?.length ?? 0;
  const fireWindow = (eventName: string) => {
    windowListeners.get(eventName)?.forEach((listener) => listener());
  };
  const fireScript = (eventName: string) => {
    scripts
      .at(-1)
      ?.listeners.get(eventName)
      ?.forEach((listener) => listener());
  };

  return {
    browserWindow,
    clearedTimeouts: () => counters.clearedTimeouts,
    events,
    fireScript,
    fireWindow,
    internalListenerCount: listenerCount,
    load,
    scripts,
    timers,
  };
}

describe("createEngineLoader", () => {
  test("returns at once when the engine is already defined", async () => {
    const engine = createFakeEngine().engine;
    const harness = createLoaderHarness(engine);

    expect(await harness.load()).toBe(engine);
    expect(harness.scripts).toEqual([]);
    expect(harness.timers.size).toBe(0);
    expect(harness.internalListenerCount("xrloaded")).toBe(0);
  });

  test("injects the script once, resolves and cleans its listener and timer", async () => {
    const harness = createLoaderHarness();
    const first = harness.load();
    const second = harness.load();
    const engine = createFakeEngine().engine;

    harness.browserWindow.XR8 = engine;
    harness.fireWindow("xrloaded");

    expect(await first).toBe(engine);
    expect(await second).toBe(engine);
    expect(harness.scripts).toHaveLength(1);
    expect(harness.scripts[0]?.src).toBe("/room/1.0.0/xr.js");
    expect(harness.internalListenerCount("xrloaded")).toBe(0);
    expect(harness.timers.size).toBe(0);
    expect(harness.clearedTimeouts()).toBe(1);
  });

  test("removes the listener, timer and script on error and retries on the next call", async () => {
    const harness = createLoaderHarness();
    const first = harness.load();

    harness.fireScript("error");
    await expect(first).rejects.toThrow("could not be loaded");
    expect(harness.scripts).toHaveLength(1);
    expect(harness.scripts[0]?.isRemoved).toBe(true);
    expect(harness.internalListenerCount("xrloaded")).toBe(0);
    expect(harness.timers.size).toBe(0);

    const engine = createFakeEngine().engine;
    const retry = harness.load();

    expect(harness.scripts).toHaveLength(2);
    harness.browserWindow.XR8 = engine;
    harness.fireWindow("xrloaded");
    expect(await retry).toBe(engine);
    expect(harness.events).toEqual(["room.engine.failed"]);
  });

  test("finds an engine that arrived late after a failure without injecting again", async () => {
    const harness = createLoaderHarness();

    const first = harness.load();
    harness.fireScript("error");
    await expect(first).rejects.toThrow("could not be loaded");

    const engine = createFakeEngine().engine;
    harness.browserWindow.XR8 = engine;

    expect(await harness.load()).toBe(engine);
    expect(harness.scripts).toHaveLength(1);
  });

  test("keeps one script while a retry is in flight", async () => {
    const harness = createLoaderHarness();

    const first = harness.load();
    harness.fireScript("error");
    await expect(first).rejects.toThrow("could not be loaded");

    const retry = harness.load();
    void harness.load();
    expect(harness.scripts).toHaveLength(2);
    harness.browserWindow.XR8 = createFakeEngine().engine;
    harness.fireWindow("xrloaded");
    await retry;
    expect(harness.scripts).toHaveLength(2);
  });

  test("removes the listener and script when time runs out", async () => {
    const harness = createLoaderHarness();
    const loading = harness.load();

    harness.timers.values().next().value?.();

    await expect(loading).rejects.toThrow("could not be loaded");
    expect(harness.scripts[0]?.isRemoved).toBe(true);
    expect(harness.internalListenerCount("xrloaded")).toBe(0);
    expect(harness.timers.size).toBe(0);
  });

  test("fails when the loaded event carries no engine", async () => {
    const harness = createLoaderHarness();
    const loading = harness.load();

    harness.fireWindow("xrloaded");

    await expect(loading).rejects.toThrow("could not be loaded");
    expect(harness.scripts[0]?.isRemoved).toBe(true);
    expect(harness.internalListenerCount("xrloaded")).toBe(0);
    expect(harness.timers.size).toBe(0);
  });
});
