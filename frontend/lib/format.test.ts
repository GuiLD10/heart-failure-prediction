import { describe, expect, it } from "vitest";

import { formatMeanStd, formatMetric, formatPercent, formatThreshold } from "./format";

describe("format", () => {
  it("formata no padrão pt-BR", () => {
    expect(formatMetric(0.89612)).toBe("0,896");
    expect(formatPercent(0.9531)).toBe("95,3%");
    expect(formatThreshold(0.4)).toBe("40%");
    expect(formatMeanStd(0.875, 0.025)).toBe("0,875 ± 0,025");
  });
});
