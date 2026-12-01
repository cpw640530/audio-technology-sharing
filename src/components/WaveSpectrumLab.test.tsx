import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { WaveSpectrumLab } from "./WaveSpectrumLab";
import { LabSession } from "../hooks/useLabState";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); localStorage.clear(); });
const back = () => {};
const renderLab = () => render(<WaveSpectrumLab language="en" onBack={back} onBackToDetails={back} />);
const renderFilmLab = () => render(<LabSession topic="wave-spectrum" sharedValues={{}} onError={vi.fn()}><WaveSpectrumLab language="en" onBack={back} onBackToDetails={back} /></LabSession>);

it("uses the film two-tone defaults and removes only the 440 Hz line when muted", () => {
  localStorage.setItem("audio-lab:v1:wave-spectrum:WaveSpectrumLab.amplitudes", JSON.stringify([0.3, 0.3, 0.3]));
  renderFilmLab();
  expect(screen.getByRole("link", { name: "Back to free three-component lab" })).toHaveAttribute("href", "#/labs/wave-spectrum");
  expect(screen.getByRole("img", { name: "0-20 ms summed waveform" })).toBeInTheDocument();
  expect(screen.getByTestId("wave-spectrum-waveform")).toHaveAttribute("data-time-scale", "0-20ms");
  expect(screen.getByTestId("wave-spectrum-waveform")).toHaveAttribute("data-amplitude-scale", "-0.30..0.30");
  expect(screen.queryByRole("heading", { name: "3D: components and sum" })).not.toBeInTheDocument();
  expect(screen.getByRole("slider", { name: "440 Hz" })).toHaveValue("0.06");
  expect(screen.getByRole("slider", { name: "440 Hz" })).toHaveAttribute("max", "0.18");
  expect(screen.queryByRole("slider", { name: "220 Hz" })).not.toBeInTheDocument();
  expect(screen.queryByRole("slider", { name: "440 Hz phase" })).not.toBeInTheDocument();
  expect(screen.queryByRole("slider", { name: "750 Hz phase" })).not.toBeInTheDocument();
  expect(screen.getByTestId("spectrum-line-0")).toHaveAttribute("data-amplitude", "0.12");
  const initialWaveform = screen.getByTestId("wave-spectrum-waveform").getAttribute("d");
  fireEvent.change(screen.getByRole("slider", { name: "440 Hz" }), { target: { value: "0.09" } });
  expect(screen.getByTestId("wave-spectrum-waveform").getAttribute("d")).not.toBe(initialWaveform);
  fireEvent.click(screen.getByRole("button", { name: "Fundamental only" }));
  expect(screen.getByRole("slider", { name: "440 Hz" })).toHaveValue("0");
  expect(screen.getByTestId("spectrum-line-0")).toHaveAttribute("data-amplitude", "0.12");
  expect(screen.queryByTestId("spectrum-line-1")).not.toBeInTheDocument();
  expect(screen.queryByText(/Change φ₃/)).not.toBeInTheDocument();
});

it("switches between the film preset and free mode without mixing state shapes", () => {
  const view = render(<LabSession topic="wave-spectrum" sharedValues={{}} onError={vi.fn()}><WaveSpectrumLab language="en" onBack={back} onBackToDetails={back} /></LabSession>);
  expect(screen.getByRole("slider", { name: "440 Hz" })).toHaveValue("0.06");
  view.rerender(<LabSession topic="wave-spectrum" onError={vi.fn()}><WaveSpectrumLab language="en" onBack={back} onBackToDetails={back} /></LabSession>);
  expect(screen.getByRole("slider", { name: "250 Hz" })).toHaveValue("0.25");
  expect(screen.getByRole("slider", { name: "750 Hz phase" })).toHaveValue("0");
  expect(screen.queryByTestId("wave-spectrum-waveform")).not.toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Time: summed waveform" })).not.toBeInTheDocument();
});

it("exposes the film preset from the free experiment", () => {
  renderLab();
  expect(screen.getByRole("link", { name: "220 Hz + 440 Hz two-tone experiment" })).toHaveAttribute("href", "#/labs/wave-spectrum?preset=two-tones");
});

it("changes only the selected component and keeps amplitude lines fixed for a phase change", () => {
  const view = renderLab();
  expect(screen.queryByRole("heading", { name: "Time: components and sum" })).not.toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Ideal amplitude line spectrum" })).toBeInTheDocument();
  const rms = screen.getByTestId("wave-spectrum-rms").textContent;
  fireEvent.change(screen.getByRole("slider", { name: "750 Hz phase" }), { target: { value: "90" } });
  expect(screen.getByTestId("wave-spectrum-rms")).toHaveTextContent(rms!);
  expect(screen.getByTestId("spectrum-line-2")).toHaveAttribute("data-amplitude", "0.1");
  fireEvent.change(screen.getByRole("slider", { name: "500 Hz" }), { target: { value: "0.3" } });
  expect(screen.getByTestId("spectrum-line-1")).toHaveAttribute("data-amplitude", "0.3");
  view.rerender(<WaveSpectrumLab language="zh-Hant" onBack={back} onBackToDetails={back} />);
  expect(screen.getByRole("slider", { name: "500 Hz" })).toHaveValue("0.3");
  expect(screen.getByRole("slider", { name: "750 Hz phase" })).toHaveValue("90");
});

function mockAudio(resume = () => Promise.resolve()) {
  const oscillator = { frequency: { value: 0 }, setPeriodicWave: vi.fn(), connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() };
  const gain = { gain: { value: 0 }, connect: vi.fn(), disconnect: vi.fn() };
  const context = { createOscillator: () => oscillator, createGain: () => gain, createPeriodicWave: vi.fn((_real: Float32Array, _imag: Float32Array, _options: PeriodicWaveConstraints) => ({})), destination: {}, resume, close: vi.fn(() => Promise.resolve()) };
  vi.stubGlobal("AudioContext", vi.fn(function () { return context; }));
  return { context, oscillator, gain };
}

it("plays unnormalized matching coefficients, updates live, and closes on exit", async () => {
  const { context, oscillator, gain } = mockAudio();
  const view = renderLab();
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  await waitFor(() => expect(oscillator.start).toHaveBeenCalledOnce());
  expect(context.createPeriodicWave.mock.calls[0][2]).toEqual({ disableNormalization: true });
  expect(gain.gain.value).toBe(.15);
  fireEvent.change(screen.getByRole("slider", { name: "500 Hz" }), { target: { value: "0.3" } });
  expect(context.createPeriodicWave.mock.calls.slice(-1)[0][1][2]).toBeCloseTo(.3);
  view.unmount();
  expect(oscillator.stop).toHaveBeenCalledOnce();
  expect(context.close).toHaveBeenCalledOnce();
});

it("does not start a pending playback after leaving", async () => {
  let finish!: () => void;
  const { context, oscillator } = mockAudio(() => new Promise<void>(resolve => { finish = resolve; }));
  const view = renderLab();
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  view.unmount();
  await act(async () => finish());
  expect(oscillator.start).not.toHaveBeenCalled();
  expect(context.close).toHaveBeenCalledOnce();
});

it("reports audio failures without leaving a context open", async () => {
  const { context } = mockAudio(() => Promise.reject(new Error("blocked")));
  renderLab();
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  await screen.findByRole("alert");
  expect(context.close).toHaveBeenCalledOnce();
});
