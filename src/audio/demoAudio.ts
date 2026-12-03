// Existing synthesis demos also listen for this event to stop other article audio.
export const demoAudioEvent = "sound-article-play";

export function claimDemoAudio() {
  document.dispatchEvent(new Event(demoAudioEvent));
}
