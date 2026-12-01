import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SoundWaveLab } from "./SoundWaveLab";
import { parseSiteRoute } from "../content/topicRoutes";
import { LabSession } from "../hooks/useLabState";

afterEach(cleanup);

it("offers a selectable snapshot if copying is blocked, and reopens all five controls without playing", async () => {
  const view = render(<SoundWaveLab language="en" onBack={() => {}} />);
  fireEvent.click(screen.getByRole("button", { name: "Triangle wave" }));
  for (const [name, value] of [["Frequency", "880"], ["Amplitude", "0.8"], ["Phase", "-0.5"]]) {
    fireEvent.change(screen.getByRole("slider", { name }), { target: { value } });
  }
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Copy experiment link" }));
  const input = await screen.findByRole<HTMLInputElement>("textbox", { name: "Copy the link manually" });
  expect(input).toHaveFocus();
  const route = parseSiteRoute(new URL(input.value).hash);
  if (route.kind !== "lab" || !route.sharedValues) throw Error("Expected shared lab URL");
  const path = view.container.querySelector(".lab-wave-path")?.getAttribute("d");
  view.unmount();
  const opened = render(<LabSession topic="sound-wave" sharedValues={route.sharedValues} onError={vi.fn()}>
    <SoundWaveLab language="en" onBack={() => {}} />
  </LabSession>);
  expect(opened.container.querySelector(".lab-wave-path")).toHaveAttribute("d", path);
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.getByText("Stopped")).toBeVisible();
});

it("uses lab defaults for invalid snapshot parameters", () => {
  const route = parseSiteRoute("#/labs/sound-wave?waveform=bad&frequency=881&amplitude=0.13&phase=Infinity&compare=bad");
  if (route.kind !== "lab") throw Error("Expected lab");
  render(<LabSession topic="sound-wave" sharedValues={route.sharedValues} onError={vi.fn()}>
    <SoundWaveLab language="en" onBack={() => {}} />
  </LabSession>);
  expect(screen.getByText("Current waveform: Sine wave")).toBeVisible();
  for (const [name, value] of [["Frequency","440"], ["Amplitude","0.6"], ["Phase","0"]]) {
    expect(screen.getByRole("slider", { name })).toHaveValue(value);
  }
  expect(screen.getByRole("checkbox")).toBeChecked();
});

it("keeps the frequency control linked to the period and the original trace fixed when going up an octave", () => {
  render(<SoundWaveLab language="en" onBack={() => {}} />);
  const frequency = screen.getByRole("slider", { name: "Frequency" });
  const plot = screen.getByRole("img", { name: "Current sound waveform" });
  const reference = plot.querySelector(".sound-lab-reference")?.getAttribute("d");
  expect(frequency).toHaveAccessibleDescription(/T = 2.27 ms/);
  expect(plot.querySelector(".lab-wave-path")).toHaveAttribute("d", reference);
  fireEvent.change(frequency, { target: { value: "880" } });
  expect(frequency).toHaveAccessibleDescription(/T = 1.14 ms/);
  expect(screen.getByText(/8.8 cycles \/ 10 ms; peak ±0.60/)).toBeVisible();
  expect(plot.querySelector(".lab-wave-path")).not.toHaveAttribute("d", reference);
  expect(plot.querySelector(".sound-lab-reference")).toHaveAttribute("d", reference);
});

it("keeps frequency and the computed waveform when switching Japanese to Korean", () => {
  const back = () => {};
  const view = render(<SoundWaveLab language="ja" onBack={back} onBackToDetails={back} />);
  expect(screen.getByRole("heading", { name: "音の波形実験室" })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("slider", { name: "周波数" }), { target: { value: "550" } });
  const path = view.container.querySelector(".lab-wave-path")?.getAttribute("d");
  view.rerender(<SoundWaveLab language="ko" onBack={back} onBackToDetails={back} />);
  expect(screen.getByRole("heading", { name: "소리 파형 실험실" })).toBeInTheDocument();
  expect(screen.getByRole("slider", { name: "주파수" })).toHaveValue("550");
  expect(screen.getByRole("button", { name: "상세 설명으로 돌아가기" })).toBeInTheDocument();
  expect(view.container.querySelector(".lab-wave-path")?.getAttribute("d")).toBe(path);
  view.rerender(<SoundWaveLab language="zh-Hant" onBack={back} onBackToDetails={back} />);
  expect(screen.getByRole("slider", { name: "頻率" })).toHaveValue("550");
  expect(view.container.querySelector(".lab-wave-path")?.getAttribute("d")).toBe(path);
});
