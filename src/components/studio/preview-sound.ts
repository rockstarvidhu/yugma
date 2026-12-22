// Streety, partypopper.flac (CC0) https://freesound.org/people/Streety/sounds/26349/
// Play during the Preview gesture, independently of the invitation soundtrack.
export function playPreviewPop() {
  if (typeof Audio === "undefined") return;
  const popper = new Audio("/media/party-popper.mp3");
  popper.volume = 0.55;
  void popper.play()?.catch(() => {
    // Playback may be blocked by the browser.
  });
}
