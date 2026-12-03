import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SpatialAudioLab } from "./SpatialAudioLab";
import { createSpatialHeadphoneChannels, spatialHeadphoneSignal, SpatialHeadphoneABComparison } from "./SpatialHeadphoneABComparison";

const claimDemoAudio = vi.hoisted(() => vi.fn());
vi.mock("../audio/demoAudio", () => ({ claimDemoAudio }));

function createAudioContextMock() {
  const channels: Float32Array[] = [];
  let state: AudioContextState = "running";
  const source = {
    buffer: null as AudioBuffer | null,
    connect: vi.fn(),
    disconnect: vi.fn(),
    onended: null as (() => void) | null,
    start: vi.fn(),
    stop: vi.fn()
  };
  const context = {
    close: vi.fn(async () => { state = "closed"; }),
    createBuffer: vi.fn((channelCount: number, length: number) => {
      const bufferChannels = Array.from({ length: channelCount }, () => new Float32Array(length));
      channels.push(...bufferChannels);
      return { getChannelData: (channel: number) => bufferChannels[channel] };
    }),
    createBufferSource: vi.fn(() => source),
    destination: {},
    get state() { return state; },
    resume: vi.fn(async () => undefined)
  };
  return { channels, context, source };
}

afterEach(() => {
  cleanup();
  localStorage.removeItem("SpatialAudioLab.mode");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  claimDemoAudio.mockReset();
});

it("keeps the controlled ITD and ILD signals separate", () => {
  const itd = createSpatialHeadphoneChannels("itd", "L");
  const delaySamples = Math.round(spatialHeadphoneSignal.itdMs / 1000 * spatialHeadphoneSignal.sampleRate);
  expect(itd[1].slice(0, delaySamples).every(sample => sample === 0)).toBe(true);
  expect(itd[0].slice(0, delaySamples).some(sample => Math.abs(sample) > 0)).toBe(true);
  expect(Math.max(...itd[0].map(Math.abs))).toBeCloseTo(Math.max(...itd[1].map(Math.abs)), 5);

  const ild = createSpatialHeadphoneChannels("ild", "L");
  const firstLeft = ild[0].findIndex(sample => Math.abs(sample) > 0);
  const firstRight = ild[1].findIndex(sample => Math.abs(sample) > 0);
  const leftPeak = Math.max(...ild[0].map(Math.abs));
  const rightPeak = Math.max(...ild[1].map(Math.abs));
  expect(firstLeft).toBe(firstRight);
  expect(leftPeak / rightPeak).toBeCloseTo(10 ** (spatialHeadphoneSignal.ildDb / 20), 2);
});

it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders the A/B controls in %s", language => {
  const { container } = render(<SpatialHeadphoneABComparison language={language} relativeAngle={-35} />);
  expect(screen.getByTestId("spatial-headphone-ab")).toBeInTheDocument();
  expect(container.querySelectorAll("button")).toHaveLength(2);
  expect(container.textContent).not.toMatch(/undefined|NaN|Infinity/);
});

it("wires the headphone comparison into binaural mode", () => {
  render(<SpatialAudioLab language="en" onBack={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Binaural rendering" }));
  expect(screen.getByTestId("spatial-headphone-ab")).toBeInTheDocument();
});

it("claims demo audio and cleans up the active A/B source when switching and unmounting", async () => {
  const first = createAudioContextMock();
  const second = createAudioContextMock();
  const contexts = [first, second];
  vi.stubGlobal("AudioContext", vi.fn(() => contexts.shift()!.context));
  const view = render(<SpatialHeadphoneABComparison language="en" relativeAngle={-35} />);

  fireEvent.click(screen.getByRole("button", { name: /A · ITD only/ }));
  await waitFor(() => expect(first.source.start).toHaveBeenCalledTimes(1));
  expect(claimDemoAudio).toHaveBeenCalledTimes(1);
  expect(first.context.createBuffer).toHaveBeenCalledWith(2, spatialHeadphoneSignal.durationSeconds * spatialHeadphoneSignal.sampleRate, spatialHeadphoneSignal.sampleRate);

  fireEvent.click(screen.getByRole("button", { name: /B · ILD only/ }));
  await waitFor(() => expect(second.source.start).toHaveBeenCalledTimes(1));
  expect(first.source.stop).toHaveBeenCalledTimes(1);
  expect(first.source.disconnect).toHaveBeenCalledTimes(1);
  expect(first.context.close).toHaveBeenCalledTimes(1);
  expect(claimDemoAudio).toHaveBeenCalledTimes(2);

  view.unmount();
  expect(second.source.stop).toHaveBeenCalledTimes(1);
  expect(second.source.disconnect).toHaveBeenCalledTimes(1);
  expect(second.context.close).toHaveBeenCalledTimes(1);
});
