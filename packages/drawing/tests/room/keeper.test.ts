import { describe, expect, test } from "bun:test";

import { createRoomKeeper } from "@ovr/drawing/room/keeper";
import type { KeeperStore } from "@ovr/drawing/room/keeper";
import type { RoomState } from "@ovr/drawing/room/state";

const ignoreAnswer: (isGranted: boolean) => void = () => {};

function createStore(): KeeperStore & { history: string[] } {
  let state: RoomState = { isOn: false, status: "off", failure: null, run: 0 };
  const listeners = new Set<() => void>();
  const history: string[] = [];

  function publish(next: RoomState): void {
    state = next;
    history.push(next.isOn ? next.status : `off ${next.failure ?? ""}`.trim());
    listeners.forEach((listener) => listener());
  }

  return {
    history,
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    turnOn: (status) => publish({ isOn: true, status, failure: null, run: state.run + 1 }),
    allow: () => {
      if (state.isOn && state.status === "waiting") {
        publish({ ...state, status: "loading" });
      }
    },
    turnOff: (failure) =>
      publish({ isOn: false, status: "off", failure: failure ?? null, run: state.run }),
  };
}

function createDocument() {
  const listeners = new Set<() => void>();
  const document = {
    hidden: false,
    addEventListener: (_eventName: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_eventName: string, listener: () => void) => listeners.delete(listener),
  };
  const show = (isHidden: boolean): void => {
    document.hidden = isHidden;
    listeners.forEach((listener) => listener());
  };

  return { document, show };
}

function createKeeperHarness() {
  const store = createStore();
  const { document, show } = createDocument();
  const calls: string[] = [];
  const keeper = createRoomKeeper({
    store,
    document,
    shelf: {
      stash: () => calls.push("stash"),
      restore: () => calls.push("restore"),
      empty: () => calls.push("empty"),
    },
  });

  return { keeper, store, show, calls };
}

describe("createRoomKeeper", () => {
  test("waits for motion access before the engine may load", async () => {
    const { keeper, store } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    expect(store.getState().status).toBe("waiting");
    await Bun.sleep(0);

    expect(store.getState().status).toBe("loading");
  });

  test("goes to the normal camera and remembers a denied permission", async () => {
    const { keeper, store } = createKeeperHarness();

    keeper.begin(Promise.resolve(false));
    await Bun.sleep(0);

    expect(store.getState()).toMatchObject({ isOn: false, failure: "denied" });
    expect(keeper.isDenied()).toBe(true);
  });

  test("goes to the normal camera without remembering a permission that could not be asked", async () => {
    const { keeper, store } = createKeeperHarness();

    keeper.begin(Promise.reject(new Error("not allowed")));
    await Bun.sleep(0);

    expect(store.getState()).toMatchObject({ isOn: false, failure: "failed" });
    expect(keeper.isDenied()).toBe(false);
  });

  test("leaves for the front camera and comes back without asking again", async () => {
    const { keeper, store, calls } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    await Bun.sleep(0);
    keeper.want(false);
    expect(store.getState()).toMatchObject({ isOn: false, failure: null });
    expect(calls).toContain("stash");
    keeper.want(true);

    expect(store.getState()).toMatchObject({ isOn: true, status: "loading" });
  });

  test("enters again after one interruption and stays out after the second", async () => {
    const { keeper, store } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    await Bun.sleep(0);
    keeper.fail("interrupted");
    expect(store.getState()).toMatchObject({ isOn: true, status: "loading", run: 2 });
    keeper.fail("interrupted");

    expect(store.getState()).toMatchObject({ isOn: false, failure: "interrupted" });
    keeper.want(false);
    keeper.want(true);
    expect(store.getState().isOn).toBe(false);
  });

  test("does not retry a start that failed", async () => {
    const { keeper, store } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    await Bun.sleep(0);
    keeper.fail("failed");

    expect(store.getState()).toMatchObject({ isOn: false, failure: "failed" });
  });

  test("waits for the page to be visible before entering again", async () => {
    const { keeper, store, show } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    await Bun.sleep(0);
    show(true);
    keeper.fail("interrupted");
    expect(store.getState().status).toBe("waiting");
    show(false);

    expect(store.getState().status).toBe("loading");
  });

  test("puts things back once a surface is searched", async () => {
    const { keeper, store, calls } = createKeeperHarness();

    keeper.begin(Promise.resolve(true));
    await Bun.sleep(0);
    store.turnOn("loading");
    expect(calls).not.toContain("restore");
    const searching = { ...store.getState(), status: "searching" as const };
    store.getState = () => searching;
    store.turnOff();
    expect(calls).toContain("restore");
  });

  test("ignores flips and late answers after the conversation ends", async () => {
    const { keeper, store } = createKeeperHarness();
    let grant = ignoreAnswer;

    keeper.begin(
      new Promise<boolean>((resolve) => {
        grant = resolve;
      }),
    );
    keeper.end();
    grant(true);
    await Bun.sleep(0);
    keeper.want(true);

    expect(store.getState().isOn).toBe(false);
  });
});
