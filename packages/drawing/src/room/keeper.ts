import type { RoomFailure, RoomState } from "@ovr/drawing/room/state";

const MAXIMUM_FAILURE_COUNT = 2;

export type KeeperStore = {
  getState: () => RoomState;
  subscribe: (listener: () => void) => () => void;
  turnOn: (status: "waiting" | "loading") => void;
  allow: () => void;
  turnOff: (failure?: RoomFailure) => void;
};

export type KeeperShelf = {
  stash: () => void;
  restore: () => void;
  empty: () => void;
};

export type KeeperDocument = {
  readonly hidden: boolean;
  addEventListener: (eventName: string, listener: () => void) => void;
  removeEventListener: (eventName: string, listener: () => void) => void;
};

export type RoomKeeperRequest = {
  store: KeeperStore;
  shelf: KeeperShelf;
  document: KeeperDocument;
};

export type RoomKeeper = {
  isDenied: () => boolean;
  begin: (motion: Promise<boolean>) => void;
  want: (isWanted: boolean) => void;
  fail: (failure: RoomFailure) => void;
  forget: () => void;
  end: () => void;
};

type KeeperState = {
  conversation: number;
  isActive: boolean;
  isWanted: boolean;
  isGranted: boolean;
  isDenied: boolean;
  failureCount: number;
  release: () => void;
};

type Keeper = RoomKeeperRequest & {
  state: KeeperState;
};

export function createRoomKeeper(request: RoomKeeperRequest): RoomKeeper {
  const keeper: Keeper = {
    ...request,
    state: {
      conversation: 0,
      isActive: false,
      isWanted: false,
      isGranted: false,
      isDenied: false,
      failureCount: 0,
      release: () => {},
    },
  };

  return {
    isDenied: () => keeper.state.isDenied,
    begin: (motion) => begin(keeper, motion),
    want: (isWanted) => want(keeper, isWanted),
    fail: (failure) => fail(keeper, failure),
    forget: () => keeper.shelf.empty(),
    end: () => end(keeper),
  };
}

function begin(keeper: Keeper, motion: Promise<boolean>): void {
  end(keeper);

  const conversation = keeper.state.conversation;

  Object.assign(keeper.state, { isActive: true, isWanted: true, failureCount: 0 });
  keeper.state.release = watch(keeper);
  keeper.store.turnOn("waiting");

  motion.then(
    (isGranted) => answer(keeper, conversation, isGranted),
    () => giveUp(keeper, conversation),
  );
}

function answer(keeper: Keeper, conversation: number, isGranted: boolean): void {
  if (!isGranted) {
    keeper.state.isDenied = true;
  }

  if (conversation !== keeper.state.conversation) {
    return;
  }

  keeper.state.isGranted = isGranted;

  if (!isGranted) {
    keeper.store.turnOff("denied");
    return;
  }

  keeper.store.allow();
}

function giveUp(keeper: Keeper, conversation: number): void {
  if (conversation === keeper.state.conversation) {
    keeper.state.failureCount = MAXIMUM_FAILURE_COUNT;
    keeper.store.turnOff("failed");
  }
}

function want(keeper: Keeper, isWanted: boolean): void {
  const { state, store, shelf } = keeper;

  if (!state.isActive || state.isWanted === isWanted) {
    return;
  }

  state.isWanted = isWanted;

  if (!isWanted) {
    shelf.stash();
    store.turnOff();
    return;
  }

  if (canEnter(state)) {
    store.turnOn(state.isGranted ? "loading" : "waiting");
  }
}

function canEnter(state: KeeperState): boolean {
  return state.isWanted && !state.isDenied && state.failureCount < MAXIMUM_FAILURE_COUNT;
}

function fail(keeper: Keeper, failure: RoomFailure): void {
  const { state, store, shelf, document } = keeper;

  if (!store.getState().isOn) {
    return;
  }

  state.failureCount += 1;
  shelf.stash();

  if (failure === "interrupted" && canEnter(state)) {
    store.turnOn(document.hidden ? "waiting" : "loading");
    return;
  }

  store.turnOff(failure);
}

function watch(keeper: Keeper): () => void {
  const { store, shelf, document, state } = keeper;

  const resume = (): void => {
    if (!document.hidden && state.isGranted) {
      store.allow();
    }
  };
  const unsubscribe = store.subscribe(() => {
    const { status } = store.getState();

    if (status === "searching" || status === "ready") {
      shelf.restore();
    }
  });

  document.addEventListener("visibilitychange", resume);

  return () => {
    unsubscribe();
    document.removeEventListener("visibilitychange", resume);
  };
}

function end(keeper: Keeper): void {
  const { state, store, shelf } = keeper;

  state.conversation += 1;
  state.isActive = false;
  state.isGranted = false;
  state.release();
  state.release = () => {};
  shelf.empty();

  if (store.getState().isOn || store.getState().failure !== null) {
    store.turnOff();
  }
}
