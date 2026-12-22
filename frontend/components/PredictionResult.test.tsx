import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { POSITIVE_RESULT } from "@/test/fixtures";

import { PredictionResult } from "./PredictionResult";

describe("PredictionResult", () => {
  it("mostra risco elevado, probabilidade e limiar", () => {
    render(<PredictionResult result={POSITIVE_RESULT} />);

    expect(screen.getByRole("heading", { name: /risco elevado/i })).toBeInTheDocument();
    expect(screen.getByText("95,3%")).toBeInTheDocument();
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "95.3");
    expect(screen.getByText(/limiar 50%/)).toBeInTheDocument();
    expect(screen.getByText(/não é diagnóstico/i)).toBeInTheDocument();
  });

  it("mostra risco baixo e o modo que prioriza recall", () => {
    render(
      <PredictionResult
        result={{
          ...POSITIVE_RESULT,
          prediction: 0,
          probability: 0.31,
          threshold: 0.4,
          mode: "high_recall",
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: /risco baixo/i })).toBeInTheDocument();
    expect(screen.getByText(/limiar 40%/)).toBeInTheDocument();
    expect(screen.getByText(/prioriza recall/)).toBeInTheDocument();
  });
});
