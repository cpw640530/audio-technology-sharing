import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

const claimDemoAudio = vi.hoisted(() => vi.fn());
vi.mock("../audio/demoAudio", () => ({ claimDemoAudio }));

import TtsPauseCase from "./TtsPauseCase";
import { AiAudioLab } from "./AiAudioLab";

it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders the real pause comparison in %s", language => {
  const { container, unmount } = render(<TtsPauseCase language={language} />);
  expect(screen.getByTestId("tts-pause-case")).toBeInTheDocument();
  expect(container.querySelectorAll("audio")).toHaveLength(2);
  expect(container.querySelector('audio[src$="tts-pause-short.wav"]')).toBeTruthy();
  expect(container.querySelector('audio[src$="tts-pause-long.wav"]')).toBeTruthy();
  expect(container.textContent).not.toMatch(/undefined|NaN/);
  unmount();
});

it("claims the shared audio channel and follows native playback time", () => {
  const { container } = render(<TtsPauseCase language="en" />);
  const players = Array.from(container.querySelectorAll<HTMLAudioElement>("audio"));
  const short = players[0];
  const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

  Object.defineProperty(short, "currentTime", { configurable: true, value: 0.9 });
  fireEvent.play(short);
  fireEvent.timeUpdate(short);

  expect(claimDemoAudio).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("tts-pause-current-short")).toHaveTextContent("0.900 s");
  expect(parseFloat(screen.getByTestId("tts-pause-cursor-short").style.left)).toBeCloseTo(0.9 / 1.416 * 100, 8);
  expect(screen.getByTestId("tts-pause-variant-short")).toHaveTextContent("Following the real playback position.");

  fireEvent.ended(short);
  expect(screen.getByTestId("tts-pause-current-short")).toHaveTextContent("1.416 s");
  expect(screen.getByTestId("tts-pause-variant-short")).toHaveTextContent("Use the player to listen; the timeline follows playback.");
  pause.mockRestore();
});

it("keeps the comparison numbers explicit", () => {
  render(<TtsPauseCase language="en" />);
  const summary = screen.getByRole("table");
  expect(summary).toHaveTextContent("0.250 s");
  expect(summary).toHaveTextContent("0.650 s");
  expect(summary).toHaveTextContent("1.416 s");
  expect(summary).toHaveTextContent("1.816 s");
  expect(summary).toHaveTextContent("+0.400 s");
  expect(summary).toHaveTextContent("same");
});

it("is mounted by the TTS lab parent", () => {
  render(<AiAudioLab labId="tts" language="en" onBack={() => {}} />);
  expect(screen.getByTestId("tts-pause-case")).toBeInTheDocument();
});
