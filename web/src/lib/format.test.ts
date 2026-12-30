import { describe, expect, it } from "vitest";
import { pValueTicks, withoutReferences } from "./format";

describe("pValueTicks", () => {
  it("labels powers of ten as plain decimals when the axis is short", () => {
    expect(pValueTicks([0.9, 0.04, 0.00007])).toEqual({ dtick: 1, exponentformat: "none" });
  });

  it("skips powers of ten and uses exponents when p-values get extremely small", () => {
    expect(pValueTicks([0.9, 1e-40])).toEqual({ dtick: 7, exponentformat: "power" });
  });

  it("copes with no drawable p-value", () => {
    expect(pValueTicks([])).toEqual({ dtick: 1, exponentformat: "none" });
    expect(pValueTicks([0, 1])).toEqual({ dtick: 1, exponentformat: "none" });
  });
});

describe("withoutReferences", () => {
  it.each([
    ["crossover takes precedence over noncompliance when both occur (AXIOMS §9)",
      "crossover takes precedence over noncompliance when both occur"],
    ["normal_approximation_two_proportions (SPEC §10.1/§10.2)",
      "normal_approximation_two_proportions"],
    ["df = k_control + k_intervention - 2, matching the SPEC §15.1 formula",
      "df = k_control + k_intervention - 2"],
    ["Derived p_lost = 1.2 is outside [0, 1].", "Derived p_lost = 1.2 is outside [0, 1]."],
  ])("%s", (text, clean) => {
    expect(withoutReferences(text)).toBe(clean);
  });
});
