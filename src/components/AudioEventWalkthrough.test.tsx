import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import eventAnalysis from "../../public/ai-event/dog-bark-analysis.json";
import { AudioEventWalkthrough, detectEventRuns } from "./AudioEventWalkthrough";
import { AudioEventPrinciple } from "./AudioEventPrinciple";

afterEach(cleanup);

const primaryWindow = eventAnalysis.frames.find(frame => frame.startSeconds === 1.95)!;
const manualAnnotation = eventAnalysis.annotations.find(annotation => annotation.kind === "manual")!;
const primaryWindowBounds = `[${primaryWindow.startSeconds}, ${primaryWindow.endSeconds})`;
const annotationBounds = `[${manualAnnotation.startSeconds}, ${manualAnnotation.endSeconds})`;
const manualDuration = manualAnnotation.endSeconds - manualAnnotation.startSeconds;
const manualShare = Math.round(manualDuration / eventAnalysis.classifier.windowSeconds * 100);

it("merges adjacent positive bins, includes threshold equality, and flushes the last run", () => {
  expect(detectEventRuns([.5, .8, .2, .9, .9], .5, 2)).toEqual([[0, 2], [3, 5]]);
  expect(detectEventRuns([.7, .2, .8], .5, 2)).toEqual([]);
  expect(detectEventRuns([], .5, 1)).toEqual([]);
  expect(detectEventRuns([.1, .2], 0, 1)).toEqual([[0, 2]]);
  expect(detectEventRuns([.9, 1], 1, 1)).toEqual([[1, 2]]);
});

it("rejects invalid detection parameters", () => {
  expect(() => detectEventRuns([NaN], .5, 1)).toThrow(RangeError);
  expect(() => detectEventRuns([1.1], .5, 1)).toThrow(RangeError);
  expect(() => detectEventRuns([.1], Infinity, 1)).toThrow(RangeError);
  expect(() => detectEventRuns([.1], .5, 0)).toThrow(RangeError);
  expect(() => detectEventRuns([.1], .5, 1.5)).toThrow(RangeError);
});

it("changes decisions but preserves scores and shows the short-event tradeoff", () => {
  render(<AudioEventWalkthrough language="en" />);
  const initialPath = screen.getByTestId("event-score-1").getAttribute("d");
  expect(screen.getByText(/Synthetic frame scores for generic postprocessing/)).toBeInTheDocument();
  expect(screen.getByTestId("event-result-1")).toHaveTextContent("False / missed duration: 0.5 / 0.0 s");
  fireEvent.change(screen.getByRole("combobox", { name: "Minimum retained duration" }), { target: { value: "2" } });
  expect(screen.getByTestId("event-result-1")).toHaveTextContent("False / missed duration: 0.0 / 0.5 s");
  expect(screen.queryAllByTestId("event-run-1")).toHaveLength(0);
  fireEvent.change(screen.getByRole("slider", { name: /Score threshold/ }), { target: { value: ".95" } });
  expect(screen.getByTestId("event-score-1")).toHaveAttribute("d", initialPath);
  expect(screen.queryAllByTestId("event-run-0")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: "Clip tags" }));
  expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  expect(screen.getAllByRole("meter")).toHaveLength(3);
  expect(screen.queryByTestId("event-score-1")).not.toBeInTheDocument();
});

it("uses one real YAMNet window to explain timing and keeps the reference path clear", () => {
  const { container } = render(<AudioEventPrinciple language="en" />);
  const content = container.textContent ?? "";
  expect(screen.getByRole("heading", { name: "From window scores to event intervals: ATST-F is reference only" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Reference frame encoder · ATST-F" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Reference SED head" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Class scores" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Postprocess to an interval" })).toBeInTheDocument();
  expect(content).toContain(annotationBounds);
  expect(content).toContain(primaryWindowBounds);
  expect(content).toContain(`Bark ≈ ${primaryWindow.score.toFixed(2)}`);
  expect(content).toContain(`${manualDuration.toFixed(2)} s`);
  expect(content).toContain(`${manualShare}%`);
  expect(screen.getByText(/Something appearing inside a window does not mean it lasts for the whole window/)).toBeInTheDocument();
  expect(screen.getByText(/moving the threshold from 0\.5 to 0\.7 filters the weaker neighboring window/)).toBeInTheDocument();
  expect(screen.getByText(/A separate lab scene uses preset scores over six seconds/)).toBeInTheDocument();
  expect(content).not.toContain(String(primaryWindow.score));
  expect(container.querySelector("details")).not.toHaveAttribute("open");
  expect(screen.getByText("YAMNet parameters: official patch vs this case's TFLite outer step")).toBeInTheDocument();
  expect(container.querySelector("details")).toHaveTextContent(/96 STFT analysis windows of 25 ms/);
  expect(container.querySelector("details")).toHaveTextContent(/25 \+ \(96 − 1\) × 10 = 975 ms/);
  expect(container.querySelector("details")).toHaveTextContent(/zero-based index 70/);
  expect(screen.getByRole("link", { name: /PretrainedSED/ })).toHaveAttribute("href", "https://github.com/fschmid56/PretrainedSED");
  expect(screen.getByRole("link", { name: /ICASSP 2025/ })).toHaveAttribute("href", "https://arxiv.org/abs/2409.09546");
});

it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders the event guide and walkthrough in %s", language => {
  const { container } = render(<><AudioEventPrinciple language={language} /><AudioEventWalkthrough language={language} /></>);
  const content = container.textContent ?? "";
  expect(screen.getAllByRole("img")).toHaveLength(3);
  const classicBaseline = container.querySelector("details");
  expect(classicBaseline).not.toBeNull();
  expect(content).toContain(annotationBounds);
  expect(content).toContain(primaryWindowBounds);
  expect(content).toContain(primaryWindow.score.toFixed(2));
  expect(content).toContain(manualDuration.toFixed(2));
  expect(content).toContain(`${manualShare}%`);
  expect(content).toContain(`index ${eventAnalysis.classifier.labelIndex}`);
  expect(content).toContain(String(eventAnalysis.classifier.windowSeconds));
  expect(content).toContain(String(eventAnalysis.classifier.hopSeconds));
  expect(content).not.toContain(String(primaryWindow.score));
  expect(container.innerHTML).not.toMatch(/NaN|undefined|Infinity/);
  expect(screen.getByRole("link", { name: /PretrainedSED/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /ICASSP 2025/ })).toBeInTheDocument();
  fireEvent.change(screen.getByRole("slider"), { target: { value: ".7" } });
  expect(screen.getByTestId("event-result-0")).toHaveTextContent("[1.5, 3.0) s");
});
