let sharedContext: AudioContext | null = null;

export function readSharedAudioContext(): AudioContext {
  sharedContext ??= new AudioContext();

  return sharedContext;
}
