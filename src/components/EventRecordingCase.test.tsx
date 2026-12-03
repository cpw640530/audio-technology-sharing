import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import EventRecordingCase, { detectEventIntervals, type EventRecordingAnalysis } from "./EventRecordingCase";

const claimDemoAudio = vi.hoisted(() => vi.fn());
vi.mock("../audio/demoAudio", () => ({ claimDemoAudio }));

const analysis: EventRecordingAnalysis = {
  schemaVersion: 1,
  recording: {
    file: "dog-bark-esc50-1-100032-A-0.wav",
    sampleRate: 44100,
    channels: 1,
    durationSeconds: 5,
    sha256: "f40a849a2375c8c63312a73dd2dd6c74007301fcc21b4be2ece29a642831e3d8"
  },
  classifier: {
    name: "YAMNet",
    label: "Bark",
    labelIndex: 70,
    inputSampleRate: 16000,
    windowSeconds: 0.975,
    hopSeconds: 0.4875,
    modelUrl: "https://storage.googleapis.com/mediapipe-models/audio_classifier/yamnet/float32/latest/yamnet.tflite",
    modelSha256: "4d8b4a53282dc83ef04e3e7dbc4fbc98082e34e44ed798e16c3a0cdd4c584faf"
  },
  frames: [
    { startSeconds: 0, endSeconds: 0.975, score: 0 },
    { startSeconds: 0.4875, endSeconds: 1.4625, score: 0 },
    { startSeconds: 0.975, endSeconds: 1.95, score: 0 },
    { startSeconds: 1.4625, endSeconds: 2.4375, score: 0.5859375 },
    { startSeconds: 1.95, endSeconds: 2.925, score: 0.7382812 },
    { startSeconds: 2.4375, endSeconds: 3.4125, score: 0.0078125 }
  ],
  annotations: [{ id: "dog-bark", label: "Dog bark", startSeconds: 2.23, endSeconds: 2.56, kind: "manual" }],
  waveformEnvelope: Array.from({ length: 8 }, (_, index) => ({ min: index === 4 ? -1 : 0, max: index === 4 ? 1 : 0 }))
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  claimDemoAudio.mockReset();
});

function mockAnalysisFetch() {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => analysis }));
}

describe("detectEventIntervals", () => {
  it("keeps model windows aligned and filters short positive runs", () => {
    expect(detectEventIntervals(analysis.frames, 0.5, 1)).toEqual([{
      startSeconds: 1.4625,
      endSeconds: 2.925,
      maxScore: 0.7382812,
      frameCount: 2
    }]);
    expect(detectEventIntervals(analysis.frames, 0.7, 1)).toEqual([{
      startSeconds: 1.95,
      endSeconds: 2.925,
      maxScore: 0.7382812,
      frameCount: 1
    }]);
    expect(detectEventIntervals(analysis.frames, 0.5, 3)).toEqual([]);
  });

  it("rejects invalid controls", () => {
    expect(() => detectEventIntervals(analysis.frames, -0.1, 1)).toThrow(RangeError);
    expect(() => detectEventIntervals(analysis.frames, 0.5, 0)).toThrow(RangeError);
  });
});

describe("EventRecordingCase", () => {
  it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders the real recording case in %s", async language => {
    mockAnalysisFetch();
    const view = render(<EventRecordingCase language={language} />);
    const chart = await screen.findByTestId("event-recording-chart");
    expect(chart).toBeInTheDocument();
    expect(view.container.querySelector("section[data-lab-case]")).toHaveAttribute("tabindex", "-1");
    expect(screen.getByTestId("event-recording-audio")).toHaveAttribute("src", expect.stringContaining("dog-bark-esc50-1-100032-A-0.wav"));
    expect(screen.getByTestId("event-recording-score-path")).toBeInTheDocument();
    expect(screen.getByTestId("event-recording-peak-score")).toHaveTextContent("0.7383");
    expect(screen.getByTestId("event-recording-annotation")).toHaveTextContent("2.23");
    expect(view.container.innerHTML).not.toMatch(/NaN|undefined|Infinity/);
    view.unmount();
  });

  it("updates the threshold and minimum-window policy without changing offline scores", async () => {
    mockAnalysisFetch();
    render(<EventRecordingCase language="en" />);
    await screen.findByTestId("event-recording-chart");
    const scorePath = screen.getByTestId("event-recording-score-path").getAttribute("d");
    expect(screen.getByTestId("event-recording-detected")).toHaveTextContent("[1.46, 2.93) s");
    fireEvent.change(screen.getByRole("slider", { name: "Score threshold" }), { target: { value: "0.7" } });
    expect(screen.getByTestId("event-recording-threshold-value")).toHaveTextContent("0.70");
    expect(screen.getByTestId("event-recording-detected")).toHaveTextContent("[1.95, 2.93) s");
    expect(screen.getByTestId("event-recording-score-path")).toHaveAttribute("d", scorePath!);
    fireEvent.change(screen.getByRole("combobox", { name: "Minimum consecutive windows" }), { target: { value: "2" } });
    expect(screen.getByTestId("event-recording-detected")).toHaveTextContent("No window exceeded the threshold");
  });

  it("claims the shared demo-audio owner when the native recording starts", async () => {
    mockAnalysisFetch();
    render(<EventRecordingCase language="en" />);
    const audio = await screen.findByTestId("event-recording-audio");
    fireEvent.play(audio);
    expect(claimDemoAudio).toHaveBeenCalledTimes(1);
  });
});
