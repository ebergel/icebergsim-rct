import { describe, expect, it } from "vitest";
import { DEFAULT_FORM, IDEAL_IMPERFECTIONS } from "./definition";
import {
  exampleFor,
  IMPERFECTION_EXAMPLES,
  QUICK_EXAMPLES,
  STARTING_IMPERFECTIONS,
} from "./examples";

const quick = (key: string) => {
  const example = QUICK_EXAMPLES.find((e) => e.key === key);
  if (!example) throw new Error(`no example ${key}`);
  return example;
};
const badly = (key: string) => {
  const example = IMPERFECTION_EXAMPLES.find((e) => e.key === key);
  if (!example) throw new Error(`no example ${key}`);
  return example;
};

describe("quick trial examples", () => {
  it("differ from the starting trial in exactly one thing each", () => {
    expect(quick("right-size").inputs).toBe(DEFAULT_FORM);
    expect(quick("too-small").inputs).toEqual({ ...DEFAULT_FORM, totalN: 100 });
    expect(quick("does-nothing").inputs).toEqual({ ...DEFAULT_FORM, interventionRisk: 0.2 });
  });
});

describe("imperfection examples", () => {
  it("each really contain a problem, and the page starts with one of them", () => {
    for (const { inputs } of IMPERFECTION_EXAMPLES) {
      expect([inputs.control, inputs.intervention]).not.toEqual([
        IDEAL_IMPERFECTIONS,
        IDEAL_IMPERFECTIONS,
      ]);
    }
    expect(IMPERFECTION_EXAMPLES.map((e) => e.inputs)).toContain(STARTING_IMPERFECTIONS);
  });

  it("isolate one problem at a time before combining them", () => {
    const dropOut = badly("drop-out").inputs;
    expect(dropOut.control.lossProbability).toBeGreaterThan(0);
    expect(dropOut.intervention).toEqual(dropOut.control);
    expect(dropOut.control.noncomplianceProbability).toBe(0);

    const notTaken = badly("not-taken").inputs;
    expect(notTaken.control).toEqual(IDEAL_IMPERFECTIONS);
    expect(notTaken.intervention.noncomplianceProbability).toBeGreaterThan(0);
    expect(notTaken.intervention.lossProbability).toBe(0);

    const both = badly("both").inputs;
    expect(both.intervention.lossProbability).toBeGreaterThan(0);
    expect(both.intervention.noncomplianceProbability).toBeGreaterThan(0);
  });

  it("give patients who skip the treatment the control group's risk, as the text says", () => {
    for (const { inputs } of IMPERFECTION_EXAMPLES) {
      expect(inputs.form.untreatedRisk).toBe(inputs.form.controlRisk);
    }
  });
});

describe("exampleFor", () => {
  it("finds the example whose inputs are unchanged, and none after an edit", () => {
    expect(exampleFor(QUICK_EXAMPLES, quick("too-small").inputs)?.key).toBe("too-small");
    expect(exampleFor(QUICK_EXAMPLES, { ...DEFAULT_FORM, totalN: 101 })).toBeUndefined();
    // Retyping the same values is still the same example.
    expect(exampleFor(QUICK_EXAMPLES, { ...DEFAULT_FORM, totalN: 100 })?.key).toBe("too-small");
  });
});

describe("example texts", () => {
  it("state the numbers that the inputs really contain", () => {
    expect(quick("too-small").description).toContain("100 patients");
    expect(quick("does-nothing").description).toContain("20% in both groups");
    expect(badly("drop-out").description).toContain("30%");
    expect(badly("drop-out").inputs.control.lossProbability).toBe(0.3);
    expect(badly("not-taken").description).toContain("30%");
    expect(badly("not-taken").inputs.intervention.noncomplianceProbability).toBe(0.3);
    expect(badly("both").description).toContain("20%");
    expect(badly("both").inputs.control.lossProbability).toBe(0.2);
    expect(badly("both").inputs.intervention.lossProbability).toBe(0.2);
    expect(badly("both").description).toContain("30%");
    expect(badly("both").inputs.intervention.noncomplianceProbability).toBe(0.3);
  });
});
