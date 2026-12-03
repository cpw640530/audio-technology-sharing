import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WelcomeMusic } from "./WelcomeMusic";
import { claimDemoAudio } from "../audio/demoAudio";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([false, true])("attempts autoplay and supports pause and cleanup (blocked=%s)", async blocked => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  const media = { paused: true, loop: false, preload: "", onerror: null,
    play: vi.fn(async () => { media.paused = false; }), pause: vi.fn(() => { media.paused = true; }),
    removeAttribute: vi.fn(), load: vi.fn() };
  const Media = vi.fn(() => media);
  vi.stubGlobal("Audio", Media);
  const gain = { gain: { value: 0, setTargetAtTime: vi.fn() }, connect: vi.fn() };
  const source = { buffer: null, loop: false, connect: vi.fn(), start: vi.fn() };
  const context = {
    createAnalyser: () => ({ connect: vi.fn(), fftSize: 512 }),
    sampleRate: 8000, currentTime: 0, state: "suspended", destination: {}, onstatechange: null,
    createGain: () => gain, createMediaElementSource: () => source,
    resume: vi.fn(async () => { context.state = "running"; }),
    suspend: vi.fn(async () => { context.state = "suspended"; }), close: vi.fn(async () => {})
  };
  const Constructor = vi.fn(() => context);
  if (blocked) media.play.mockRejectedValueOnce(new DOMException("blocked", "NotAllowedError"));
  vi.stubGlobal("AudioContext", Constructor);
  const { unmount, rerender } = render(<WelcomeMusic language="en" />);
  if (blocked) {
    await screen.findByRole("status");
    expect(screen.getByRole("button", { name: "Play background music" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Play background music" }));
  }
  await screen.findByRole("button", { name: "Pause background music" });
  expect(media.play).toHaveBeenCalledTimes(blocked ? 2 : 1);
  expect(media.loop).toBe(true);
  expect(media.preload).toBe("none");
  expect(Media).toHaveBeenCalledWith(expect.stringContaining("audio/merry-christmas-mr-lawrence.mp3"));
  fireEvent.change(screen.getByRole("slider"), { target: { value: "20" } });
  expect(gain.gain.setTargetAtTime).toHaveBeenCalledWith(.2, 0, .05);
  fireEvent.click(screen.getByRole("button", { name: "Pause background music" }));
  await screen.findByRole("button", { name: "Play background music" });
  fireEvent.click(screen.getByRole("button", { name: "Play background music" }));
  await screen.findByRole("button", { name: "Pause background music" });
  expect(Constructor).toHaveBeenCalledTimes(blocked ? 2 : 1);
  for (const kind of ["demo", "audio", "video"]) {
    const mediaControl = document.createElement(kind === "video" ? "video" : "audio");
    document.body.appendChild(mediaControl);
    if (kind === "demo") act(() => claimDemoAudio());
    else fireEvent(mediaControl, new Event("play", { bubbles: false }));
    expect(media.paused).toBe(true);
    const plays = media.play.mock.calls.length;
    fireEvent.ended(mediaControl);
    rerender(<WelcomeMusic language="en" autoplay={false} />);
    expect(media.play).toHaveBeenCalledTimes(plays);
    fireEvent.click(screen.getByRole("button", { name: "Play background music" }));
    await screen.findByRole("button", { name: "Pause background music" });
    mediaControl.remove();
  }
  // A rejected autoplay request arriving late must not undo a demo's pause.
  fireEvent.click(screen.getByRole("button", { name: "Pause background music" }));
  await screen.findByRole("button", { name: "Play background music" });
  let deny!: (reason: Error) => void;
  media.play.mockImplementationOnce(() => new Promise<void>((_, reject) => { deny = reject; }));
  fireEvent.click(screen.getByRole("button", { name: "Play background music" }));
  act(() => claimDemoAudio());
  await act(async () => { deny(new DOMException("interrupted", "AbortError")); });
  expect(screen.getByRole("button", { name: "Play background music" })).toBeEnabled();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  unmount();
  expect(context.close).toHaveBeenCalledTimes(blocked ? 2 : 1);
  expect(media.paused).toBe(true);
  expect(media.removeAttribute).toHaveBeenCalledWith("src");
  const pauses = media.pause.mock.calls.length;
  claimDemoAudio();
  expect(media.pause).toHaveBeenCalledTimes(pauses);
});

it("reports unavailable audio without starting playback", async () => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  vi.stubGlobal("AudioContext", vi.fn(() => { throw new Error("unavailable"); }));
  render(<WelcomeMusic language="zh" />);
  fireEvent.click(screen.getByRole("button", { name: "播放背景音乐" }));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("播放失败"));
});
