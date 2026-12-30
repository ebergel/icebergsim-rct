import { describe, expect, it } from "vitest";
import type { Manifest, SimulationResponse, Summary } from "../types";
import {
  cardTexts,
  describeComparison,
  describeResult,
  describeWarning,
  effectOf,
  outOf100,
  per100,
  rangePer100,
  type Scenario,
} from "./sentences";

// Numbers below were returned by the engine for these exact inputs (seed 12345).
const DEFAULT_SUMMARY: Summary = {
  mean_cer: 0.199975,
  mean_eer: 0.099946,
  mean_arr: 0.100029,
  mean_rr: 0.5103,
  mean_rrr: 0.4897,
  median_arr: 0.1,
  ci95_arr_empirical: [0.03, 0.17],
  ci95_rr_empirical: [0.2826, 0.8056],
  power: 0.8138,
  power_mcse: 0.0055,
  type_i_error: null,
  type_i_error_mcse: null,
  mean_nnt: 12.235,
  mean_nnh: 89.583,
};

const MANIFEST: Manifest = {
  input_hash: "a".repeat(64),
  random_seed: 12345,
  n_simulations: 5000,
  rng_algorithm: "PCG64",
  spec_version: "2.0.0-alpha.1",
  p_value_method: "likelihood_ratio",
  alpha: 0.05,
};

const WORKS: Scenario = { totalN: 400, controlRisk: 0.2, interventionRisk: 0.1 };
const NOTHING: Scenario = { totalN: 400, controlRisk: 0.2, interventionRisk: 0.2 };
const HARMS: Scenario = { totalN: 400, controlRisk: 0.1, interventionRisk: 0.2 };

function response(summary: Partial<Summary> = {}, manifest: Partial<Manifest> = {}) {
  return {
    summary: { ...DEFAULT_SUMMARY, ...summary },
    manifest: { ...MANIFEST, ...manifest },
  } as SimulationResponse;
}

function text(summary: Partial<Summary>, scenario: Scenario): string {
  const words = describeResult(response(summary), scenario);
  return [words.setup, words.headline, ...words.details].join(" ");
}

describe("effectOf", () => {
  it("reads the direction from the risks the user entered", () => {
    expect(effectOf(WORKS)).toBe("benefit");
    expect(effectOf(NOTHING)).toBe("none");
    expect(effectOf(HARMS)).toBe("harm");
  });
});

describe("outOf100", () => {
  it.each([
    [0.8138, "About 81 of 100", "About 19"],
    [0.0526, "About 5 of 100", "About 95"],
    [0.9999, "More than 99 of 100", "Fewer than 1"],
    [0.001, "Fewer than 1 of 100", "More than 99"],
  ])("%d reads as %s, leaving %s", (share, some, rest) => {
    expect(outOf100(share)).toEqual({ some, rest });
  });

  it("does not say 'about' when every simulated trial agreed", () => {
    expect(outOf100(1)).toEqual({ some: "All", rest: "None" });
    expect(outOf100(0)).toEqual({ some: "None", rest: "All" });
  });
});

describe("per100 and rangePer100", () => {
  it("names the direction instead of printing a sign", () => {
    expect(per100(0.1)).toBe("10.0 fewer");
    expect(per100(-0.0998)).toBe("10.0 more");
    expect(per100(0.0002)).toBe("no more and no fewer");
    expect(per100(null)).toBeNull();
  });

  it("describes ranges on one side of zero, across zero, and with no width", () => {
    expect(rangePer100([0.03, 0.17])).toBe("between 3.0 and 17.0 fewer");
    expect(rangePer100([-0.17, -0.03])).toBe("between 3.0 and 17.0 more");
    expect(rangePer100([-0.08, 0.08])).toBe("between 8.0 more and 8.0 fewer");
    expect(rangePer100([0, 0.09])).toBe("between 0.0 and 9.0 fewer");
    expect(rangePer100([-0.09, 0])).toBe("between 0.0 and 9.0 more");
    expect(rangePer100([0, 0])).toBeNull();
    expect(rangePer100([null, null])).toBeNull();
  });
});

describe("describeResult", () => {
  it("explains the default trial: 81 detect, 19 miss although the treatment works", () => {
    const words = describeResult(response(), WORKS);
    expect(words.setup).toBe(
      "You simulated 5,000 trials with 400 patients each. In all of them the treatment " +
        "really works: it lowers the risk of the event (a stroke, for example) from 20% to 10%.",
    );
    expect(words.headline).toBe(
      "About 81 of 100 trials like this one would detect the difference. " +
        "About 19 would miss it, although the treatment works.",
    );
    const details = words.details.join(" ");
    // The engine counts any p < alpha, also when the wrong group did better by chance.
    expect(details).toContain("p-value below 0.05");
    expect(details).toContain("whichever group did better");
    expect(details).toContain("10.0 fewer events per 100 patients");
    expect(details).toContain("between 3.0 and 17.0 fewer");
  });

  it("calls every significant result a false alarm when the risks are equal", () => {
    const all = text(
      { power: 0.0526, mean_arr: 0.00017, ci95_arr_empirical: [-0.08, 0.08] },
      NOTHING,
    );
    expect(all).toContain("the treatment does nothing: the risk of the event (a stroke, for example) is 20% in both groups");
    expect(all).toContain("About 5 of 100 trials like this one would still find a “significant”");
    expect(all).toContain("false alarm");
    expect(all).toContain("between 8.0 more and 8.0 fewer");
    expect(all).not.toMatch(/miss it|treatment works|would detect/);
  });

  it("says the treatment does harm when it raises the risk", () => {
    const all = text(
      { power: 0.8056, mean_arr: -0.0998, ci95_arr_empirical: [-0.17, -0.03] },
      HARMS,
    );
    expect(all).toContain("does harm: it raises the risk of the event (a stroke, for example) from 10% to 20%");
    expect(all).toContain("About 19 would miss it, although the treatment does harm.");
    expect(all).toContain("10.0 more events per 100 patients");
    expect(all).not.toContain("treatment works");
  });

  it("handles a unanimous simulation without claiming certainty", () => {
    const all = text({ power: 1, power_mcse: 0 }, WORKS);
    expect(all).toContain("All of the 5,000 simulated trials detected the difference.");
    expect(all).toContain("not a guarantee");
    expect(text({ power: 0, power_mcse: 0 }, WORKS)).toContain(
      "None of the 5,000 simulated trials detected the difference, although the treatment works.",
    );
    expect(text({ power: 0, power_mcse: 0 }, NOTHING)).toContain(
      "None of the 5,000 simulated trials found a “significant” difference.",
    );
  });

  it("leaves out what the engine could not compute, and says so", () => {
    const all = text({ mean_arr: null, ci95_arr_empirical: [null, null] }, WORKS);
    expect(all).toContain("could not be calculated");
    expect(all).not.toMatch(/null|NaN|undefined/);
  });

  it("adds the false-alarm sentence only when type I error was requested", () => {
    expect(text({}, WORKS)).not.toContain("type I error");
    expect(text({ type_i_error: 0.0478, type_i_error_mcse: 0.003 }, WORKS)).toContain(
      "If the treatment did nothing, about 5 of 100 trials like this one would still look " +
        "significant. That false alarm is called a type I error.",
    );
    expect(text({ type_i_error: 0, type_i_error_mcse: 0 }, WORKS)).toContain(
      "If the treatment did nothing, none of the simulated trials would look significant.",
    );
  });
});

describe("describeComparison", () => {
  const compare = (
    ideal: Partial<Summary>,
    pragmatic: Partial<Summary>,
    scenario: Scenario,
    hasProblems = true,
  ) => describeComparison(response(ideal), response(pragmatic), scenario, hasProblems);

  it("puts both scenarios in one sentence", () => {
    const words = compare({ power: 0.8138 }, { power: 0.3988, mean_arr: 0.0701 }, WORKS);
    expect(words.setup).toContain("lowers the risk of the event (a stroke, for example) from 20% to 10%");
    expect(words.setup).toContain("“Ideal”");
    expect(words.setup).toContain("“Pragmatic”");
    expect(words.headline).toBe(
      "As planned, about 81 of 100 trials like this one would detect the difference. " +
        "With these problems, about 40 of 100 would.",
    );
    expect(words.details.join(" ")).toContain(
      "the trials measured 10.0 fewer events per 100 patients as planned, and 7.0 fewer with these problems",
    );
    expect(words.details.join(" ")).not.toContain("not good news");
  });

  it("says so when no problem was set, instead of comparing a trial with itself", () => {
    const words = compare({}, {}, WORKS, false);
    expect(words.headline).toBe(
      "You set no problems, so both scenarios are the same trial and give the same result.",
    );
  });

  it("speaks of false alarms when the treatment does nothing, without blaming chance alone", () => {
    const words = compare({ power: 0.0526 }, { power: 0.42 }, NOTHING);
    expect(words.headline).toBe(
      "As planned, about 5 of 100 trials like this one would find a “significant” difference. " +
        "With these problems, about 42 of 100 would. " +
        "Every one of those is a false alarm: the treatment does nothing.",
    );
    expect(words.details.join(" ")).not.toContain("chance alone");
  });

  it("warns that a rise in detections is not good news", () => {
    const words = compare({ power: 0.8138 }, { power: 0.933, mean_arr: 0.12 }, WORKS);
    expect(words.details.join(" ")).toContain("not good news");
  });

  it("handles unanimous scenarios and missing averages", () => {
    const words = compare({ power: 1 }, { power: 0, mean_arr: null }, WORKS);
    expect(words.headline).toBe(
      "As planned, all of the simulated trials would detect the difference. " +
        "With these problems, none would.",
    );
    expect([words.setup, words.headline, ...words.details].join(" ")).not.toMatch(
      /null|NaN|undefined/,
    );
  });
});

describe("cardTexts", () => {
  const find = (summary: Partial<Summary>, scenario: Scenario, key: string) => {
    const card = cardTexts(response(summary), scenario).find((c) => c.key === key);
    if (!card) throw new Error(`no card ${key}`);
    return card;
  };

  it("writes every abbreviation out in full", () => {
    const all = cardTexts(response(), WORKS)
      .map((c) => `${c.title} ${c.detail}`)
      .join(" ");
    for (const phrase of [
      "Absolute risk reduction (ARR)",
      "Relative risk (RR)",
      "Relative risk reduction (RRR)",
      "Number needed to treat (NNT)",
      "Number needed to harm (NNH)",
      "control group (CER)",
      "treatment group (EER)",
      "Monte Carlo standard error (MCSE)",
    ]) {
      expect(all).toContain(phrase);
    }
  });

  it("does not call it power when the treatment does nothing", () => {
    expect(find({}, WORKS, "power").title).toBe("Power");
    expect(find({ power: 0.0526 }, NOTHING, "power").title).toBe("False alarms");
  });

  it("explains that NNH comes from chance when the treatment works, and NNT when it harms", () => {
    expect(find({}, WORKS, "nnh").detail).toContain("only by chance");
    expect(find({}, WORKS, "nnt").detail).not.toContain("only by chance");
    expect(find({}, HARMS, "nnt").detail).toContain("only by chance");
    expect(find({}, HARMS, "nnh").detail).not.toContain("only by chance");
  });

  it("explains a missing NNT or NNH instead of only printing a dash", () => {
    const nnh = find({ mean_nnh: null }, WORKS, "nnh");
    expect(nnh.value).toBe("—");
    expect(nnh.detail).toContain("did not look worse in any simulated trial");
    expect(find({ mean_nnt: null }, HARMS, "nnt").detail).toContain(
      "did not look better in any simulated trial",
    );
  });

  it("does not present a zero simulation error as precision", () => {
    expect(find({ power: 1, power_mcse: 0 }, WORKS, "power").detail).toContain(
      "cannot estimate its own error",
    );
  });
});

describe("describeWarning", () => {
  it("puts the engine's codes into words", () => {
    const zero = describeWarning("zero_event_cell_replicates:3955", 5000);
    expect(zero).toContain("In 3,955 of the 5,000 simulated trials, at least one group had no events");
    const empty = describeWarning(
      "zero_denominator_replicates:12 (excluded from summaries; never counted as rejections)",
      5000,
    );
    expect(empty).toContain("In 12 of the 5,000 simulated trials, one group had no patients left");
  });

  it("passes an unknown warning through unchanged", () => {
    expect(describeWarning("something_new:3", 5000)).toBe("something_new:3");
  });

  it("keeps the name of the subgroup a warning belongs to", () => {
    expect(describeWarning("low_risk: zero_event_cell_replicates:22", 3000)).toMatch(
      /^low_risk: In 22 of the 3,000 simulated trials, at least one group had no events/,
    );
    expect(describeWarning("low_risk: something_new:3", 3000)).toBe("low_risk: something_new:3");
  });

  it("explains cluster rates that had to be cut at 0% or 100%", () => {
    const tail = " (cluster rates clipped to [0, 1]; realized means are pulled inward)";
    expect(describeWarning(`latent_rates_truncated:0.0123${tail}`, 5000)).toMatch(
      /^About 1.23% of the simulated cluster event rates/,
    );
    // The engine rounds to four decimals, and warns only when there was at least one.
    expect(describeWarning(`latent_rates_truncated:0.0000${tail}`, 5000)).toMatch(
      /^Fewer than 0.01% of the simulated cluster event rates/,
    );
  });
});
