let player: HTMLAudioElement | null = null;

export function readAudioPlayer(): HTMLAudioElement {
  if (player === null) {
    player = document.createElement("audio");
    player.autoplay = true;
    player.setAttribute("playsinline", "");
  }

  return player;
}
