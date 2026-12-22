export class FakeTrack extends EventTarget implements MediaStreamTrack {
  contentHint = "";
  enabled = true;
  readonly id: string;
  readonly kind: string;
  readonly label = "Test track";
  readonly muted = false;
  onended: MediaStreamTrack["onended"] = null;
  onmute: MediaStreamTrack["onmute"] = null;
  onunmute: MediaStreamTrack["onunmute"] = null;
  readonly readyState: MediaStreamTrackState = "live";
  isStopped = false;

  constructor(kind: string) {
    super();
    this.kind = kind;
    this.id = `${kind}-track`;
  }

  applyConstraints(): Promise<void> {
    return Promise.resolve();
  }

  clone(): MediaStreamTrack {
    return new FakeTrack(this.kind);
  }

  getCapabilities(): MediaTrackCapabilities {
    return {};
  }

  getConstraints(): MediaTrackConstraints {
    return {};
  }

  getSettings(): MediaTrackSettings {
    return {};
  }

  stop(): void {
    this.isStopped = true;
  }
}

export function createFakeTrack(kind: "audio" | "video"): FakeTrack {
  return new FakeTrack(kind);
}
