import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TtsPrinciple } from "./TtsPrinciple";

it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders one bounded TTS journey in %s", language => {
  const { container } = render(<TtsPrinciple language={language} />);
  expect(container.querySelectorAll("section.sound-topic-section.tts-principle")).toHaveLength(1);
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  expect(container.querySelectorAll("ol.ai-topic-flow.tts-journey-strip > li")).toHaveLength(4);
  expect(container.querySelectorAll("ol.tts-journey-strip > li svg")).toHaveLength(4);
  expect(container).toHaveTextContent("Hello, AI!");
  for (const value of ["0.40 s", "10 ms", "24 kHz", "9600"]) {
    expect(container).toHaveTextContent(value);
  }
  expect(container).toHaveTextContent("PCM");
  expect(container.querySelector('a[href="https://arxiv.org/abs/2006.04558"]')).toBeTruthy();
  expect(container.querySelector('a[href="https://arxiv.org/abs/2010.05646"]')).toBeTruthy();
  expect(container).not.toHaveTextContent("undefined");
});

it.each([
  ["zh", "逗号"],
  ["zh-Hant", "逗號"],
  ["en", "comma"],
  ["ja", "コンマ"],
  ["ko", "쉼표"]
] as const)("keeps the selected-language pause explanation in %s", (language, marker) => {
  const { container } = render(<TtsPrinciple language={language} />);
  expect(container).toHaveTextContent(marker);
  expect(container).toHaveTextContent("0.40 s");
});

it("explains timing, representations, and model boundaries without fabricating inference output", () => {
  const { container } = render(<TtsPrinciple language="en" />);
  const stages = screen.getAllByRole("listitem");
  expect(stages[1]).toHaveTextContent(/pronunciation duration.*pause/i);
  expect(stages[2]).toHaveTextContent(/assumed 10 ms hop.*40 hops/i);
  expect(stages[2]).toHaveTextContent(/not a model measurement/i);
  expect(stages[3]).toHaveTextContent(/codec tokens.*matching decoder/i);
  expect(stages[3]).toHaveTextContent(/9600 silent samples.*24 kHz/i);
  expect(stages[3]).toHaveTextContent(/AI starts later.*neither word was synthesized again/i);
  expect(container).not.toHaveTextContent("Hello, A I!");
  expect(container.querySelector("canvas")).toBeNull();
});
