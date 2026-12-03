import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import CodecResidualCase, { quantizeCodecResidual } from "./CodecResidualCase";

afterEach(cleanup);

describe("CodecResidualCase", () => {
  it("uses the first residual as the second nearest-codeword input", () => {
    const result = quantizeCodecResidual([0.7, -0.4]);

    expect(result.levelOneIndex).toBe(2);
    expect(result.levelTwoIndex).toBe(1);
    expect(result.residual[0]).toBeCloseTo(-0.3);
    expect(result.residual[1]).toBeCloseTo(0.6);
    expect(result.reconstruction).toEqual([0.5, -0.5]);
    expect(result.error[0]).toBeCloseTo(0.2);
    expect(result.error[1]).toBeCloseTo(0.1);
  });

  it.each(["zh", "zh-Hant", "en", "ja", "ko"] as const)("renders the interactive RVQ evidence in %s", language => {
    const { container } = render(<CodecResidualCase language={language} />);

    expect(screen.getByTestId("codec-residual-case")).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.getByTestId("codec-residual-level-1-index")).toHaveTextContent(/^[0-3]$/);
    expect(screen.getByTestId("codec-residual-level-2-index")).toHaveTextContent(/^[0-3]$/);
    expect(screen.getByTestId("codec-residual-indices")).toHaveTextContent(/^\[[0-3], [0-3]\]$/);
    expect(screen.getByTestId("codec-residual-rate")).toHaveAttribute("data-total-bits", "4");
    expect(screen.getByTestId("codec-residual-rate")).toHaveTextContent("4 × 50 = 200 bit/s");
    expect(container.innerHTML).not.toMatch(/NaN|undefined|Infinity/);
  });

  it("reproduces the article example: a different input need not change either index", () => {
    const [before, after] = [0.70, 0.80].map(x => quantizeCodecResidual([x, -0.40]));
    expect([after.levelOneIndex, after.levelTwoIndex]).toEqual([before.levelOneIndex, before.levelTwoIndex]);
    expect(after.reconstruction).toEqual(before.reconstruction);
    expect(after.error[0] - before.error[0]).toBeCloseTo(0.1);
  });

  it("explains why the second toy codebook cannot preserve an exact first-stage match", () => {
    const { residual, error } = quantizeCodecResidual([1, -1]);
    expect(residual).toEqual([0, 0]);
    expect(Math.hypot(...error)).toBeGreaterThan(0);
  });

  it("updates indices, residual and reconstruction when the input moves", () => {
    render(<CodecResidualCase language="en" />);

    expect(screen.getByTestId("codec-residual-indices")).toHaveTextContent("[2, 1]");
    fireEvent.change(screen.getByRole("slider", { name: "Component x₀" }), { target: { value: "-1.25" } });

    expect(screen.getByTestId("codec-residual-level-1-index")).toHaveTextContent("0");
    expect(screen.getByTestId("codec-residual-residual")).toHaveTextContent("[-0.25, 0.60]");
    expect(screen.getByTestId("codec-residual-reconstruction")).toHaveTextContent("[-1.50, -0.50]");
    expect(screen.getByTestId("codec-residual-indices")).toHaveTextContent("[0, 1]");
  });
});
