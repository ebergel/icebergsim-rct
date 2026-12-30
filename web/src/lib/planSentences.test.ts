// The powers and sizes below are real engine results (seed 12345), rounded to four decimals.
import { describe, expect, it } from "vitest";
import type {
  ClusterPrePostResponse,
  ClusterPrePostSampleSizeResponse,
  ClusterResponse,
  ClusterSampleSizeResponse,
  PowerCurveResponse,
  SampleSizeResponse,
  StoppingResponse,
  SubgroupsResponse,
  Summary,
} from "../types";
import {
  describeCluster,
  describePrePost,
  describeSampleSize,
  describeStopping,
  describeSubgroups,
  type SampleSizePlan,
} from "./planSentences";
import type { ResultWords } from "./sentences";

const all = ({ setup, headline, details }: ResultWords) => [setup, headline, ...details].join(" ");

const MANIFEST = {
  input_hash: "a".repeat(64),
  random_seed: 12345,
  n_simulations: 5000,
  rng_algorithm: "PCG64",
  spec_version: "2.0.0-alpha.1",
};

describe("describeSampleSize", () => {
  const PLAN: SampleSizePlan = {
    controlRisk: 0.2,
    interventionRisk: 0.1,
    alpha: 0.05,
    power: 0.8,
    alternative: "two_sided",
    nSimulations: 2000,
  };

  function size(n_control: number, n_intervention: number): SampleSizeResponse {
    return {
      n_control,
      n_intervention,
      n_total: n_control + n_intervention,
      unrounded_n_control: n_control,
      unrounded_n_intervention: n_intervention,
      allocation_ratio_intervention_to_control: n_intervention / n_control,
      formula: "normal_approximation_two_proportions",
    };
  }

  function curve(points: [number, number][]): PowerCurveResponse {
    return {
      ...MANIFEST,
      points: points.map(([total_n, power]) => ({
        total_n,
        n_control: total_n / 2,
        n_intervention: total_n / 2,
        power,
        power_mcse: 0.01,
      })),
      plot: { total_n: [], power: [], power_mcse: [] },
    };
  }

  const IDEAL = curve([
    [198, 0.512],
    [394, 0.802],
    [592, 0.931],
  ]);

  it("starts with the number of patients and what it buys", () => {
    const words = describeSampleSize(size(197, 197), PLAN, IDEAL, null);
    expect(words.setup).toContain("20% in the control group and 10% in the treatment group");
    expect(words.headline).toBe("The trial needs 394 patients: 197 in each group.");
    const text = all(words);
    expect(text).toContain("80 of 100 trials like this one");
    expect(text).toContain("p-value below 0.05");
    expect(text).toContain("simulated 2,000 trials of each size");
    expect(text).toContain("With 394 patients, about 80 of 100 detected the difference");
    expect(text).toContain("with 198, about 51 of 100");
    expect(text).toContain("assumes that every patient takes the treatment");
    expect(text).not.toContain("one-sided");
  });

  it("gives both sizes when the groups are not equal", () => {
    expect(describeSampleSize(size(161, 322), PLAN, null, null).headline).toBe(
      "The trial needs 483 patients: 161 in the control group and 322 in the treatment group.",
    );
  });

  it("says nothing about a simulation that failed or did not include that size", () => {
    expect(all(describeSampleSize(size(197, 197), PLAN, null, null))).not.toContain("simulated");
    expect(all(describeSampleSize(size(197, 197), PLAN, curve([[198, 0.5]]), null))).not.toContain(
      "simulated",
    );
  });

  it("tells the cost of the problems, and only when there is one", () => {
    const worse = all(
      describeSampleSize(size(197, 197), PLAN, IDEAL, curve([[394, 0.507]])),
    );
    expect(worse).toContain("With the problems you set, about 51 of 100 would detect it");
    expect(worse).toContain("more patients, or fewer problems");
    expect(worse).not.toContain("assumes that every patient");
    const same = all(describeSampleSize(size(197, 197), PLAN, IDEAL, curve([[394, 0.803]])));
    expect(same).toContain("With the problems you set, about 80 of 100");
    expect(same).not.toContain("fewer problems");
  });

  it("warns that a one-sided formula and the two-sided simulation differ", () => {
    const text = all(
      describeSampleSize(
        size(155, 155),
        { ...PLAN, alternative: "superiority_one_sided" },
        curve([[310, 0.69]]),
        null,
      ),
    );
    expect(text).toContain("one-sided");
    expect(text).toContain("simulation always uses a two-sided test");
  });
});

describe("describeStopping", () => {
  const WORKS = { totalN: 800, controlRisk: 0.2, interventionRisk: 0.1 };
  const NOTHING = { ...WORKS, interventionRisk: 0.2 };

  function stopping(
    summary: Partial<StoppingResponse["summary"]> = {},
    plan: Partial<StoppingResponse["plan"]> = {},
  ): StoppingResponse {
    return {
      manifest: MANIFEST,
      plan: {
        rule: "peto",
        n_interims: 3,
        information_fractions: [0.25, 0.5, 0.75],
        interim_p_thresholds: [0.001, 0.001, 0.001],
        final_p_threshold: 0.05,
        enabled: true,
        stop_for: "benefit_or_harm",
        minimum_total_events: null,
        ...plan,
      },
      look_sample_sizes: [],
      summary: {
        proportion_stopped_any: 0.5904,
        proportion_stopped_benefit: 0.5904,
        proportion_stopped_harm: 0,
        proportion_stopped_by_look: [],
        mean_fraction_at_stop: 0.6,
        final_power_including_stops: 0.979,
        type_i_error_including_stops: null,
        type_i_error_mcse: null,
        ...summary,
      },
      plots: {
        stop_by_look: {
          looks: [],
          information_fractions: [],
          proportions: [],
          proportion_reaching_final: 0.4096,
        },
      },
    };
  }

  it("says how many stop early and how many detect the difference in total", () => {
    const words = describeStopping(stopping(), WORKS);
    expect(words.setup).toContain("looked at its data 3 times before the planned end");
    expect(words.headline).toBe(
      "About 59 of 100 trials like this one would stop early. In total, about 98 of 100 would " +
        "detect the difference, early or at the end.",
    );
    const text = all(words);
    expect(text).toContain("0.001 at every look, and 0.05 at the end");
    expect(text).toContain(
      "About 59 of 100 stopped because the treatment looked better, and none because it looked worse",
    );
    expect(text).toContain("after 60% of the planned patients");
    expect(text).toContain("Tick the Type I error box");
  });

  it("lists limits that change from look to look, and counts the looks in words", () => {
    const rule = { interim_p_thresholds: [0.0001, 0.004, 0.019], final_p_threshold: 0.043 };
    expect(all(describeStopping(stopping({}, rule), WORKS))).toContain(
      "0.0001, 0.004 and 0.019 at the looks, and 0.043 at the end",
    );
    const once = { n_interims: 1, interim_p_thresholds: [0.001] };
    const text = all(describeStopping(stopping({}, once), WORKS));
    expect(text).toContain("looked at its data once before");
    expect(text).toContain("0.001 at the look, and 0.05 at the end");
    expect(all(describeStopping(stopping({}, { n_interims: 2 }), WORKS))).toContain("data twice");
  });

  it("reports the false alarms when they were simulated", () => {
    const text = all(describeStopping(stopping({ type_i_error_including_stops: 0.1296 }), WORKS));
    expect(text).toContain("If the treatment did nothing, about 13 of 100 trials like this one");
    expect(text).toContain("type I error");
    expect(text).not.toContain("Tick the");
  });

  it("calls every detection a false alarm when the treatment does nothing", () => {
    const text = all(
      describeStopping(
        stopping({
          proportion_stopped_any: 0.0024,
          proportion_stopped_benefit: 0.0012,
          proportion_stopped_harm: 0.0012,
          final_power_including_stops: 0.0534,
          type_i_error_including_stops: 0.0468,
        }),
        NOTHING,
      ),
    );
    expect(text).toContain("Fewer than 1 of 100 trials like this one would stop early");
    expect(text).toContain("about 5 of 100 would find a “significant” difference");
    expect(text).toContain("false alarm");
    expect(text).not.toMatch(/detect the difference|If the treatment did nothing|Tick the/);
  });

  it("handles trials that never stop early", () => {
    const text = all(
      describeStopping(
        stopping(
          {
            proportion_stopped_any: 0,
            proportion_stopped_benefit: 0,
            mean_fraction_at_stop: null,
          },
          { minimum_total_events: 1000 },
        ),
        WORKS,
      ),
    );
    expect(text).toContain("None of the simulated trials would stop early");
    expect(text).toContain("before 1,000 events had happened");
    expect(text).not.toMatch(/on average|looked better, and/);
  });

  it("names the only direction that may stop the trial", () => {
    const benefit = all(describeStopping(stopping({}, { stop_for: "benefit" }), WORKS));
    expect(benefit).toContain("ready to stop if the treatment looked better");
    expect(benefit).not.toContain("because it looked worse");
    const harm = all(describeStopping(stopping({}, { stop_for: "harm" }), WORKS));
    expect(harm).toContain("ready to stop if the treatment looked worse");
  });
});

describe("describeSubgroups", () => {
  const HIGH = { id: "high_risk", totalN: 200, controlRisk: 0.3, interventionRisk: 0.15 };
  const LOW = { id: "low_risk", totalN: 200, controlRisk: 0.1, interventionRisk: 0.05 };
  const NONE = { id: "none", totalN: 200, controlRisk: 0.2, interventionRisk: 0.2 };
  const HARMED = { id: "harmed", totalN: 400, controlRisk: 0.15, interventionRisk: 0.3 };

  function family(powers: [string, string, number][], aggregate: number): SubgroupsResponse {
    const summary = (power: number) => ({ power }) as Summary;
    return {
      manifest: { ...MANIFEST, n_simulations: 3000 },
      subgroups: powers.map(([id, label, power]) => ({
        id,
        label,
        n_control: 100,
        n_intervention: 100,
        summary: summary(power),
      })),
      aggregate: { summary: summary(aggregate) },
      plots: { forest: { rows: [] } },
      warnings: [],
      notes: [],
    };
  }

  it("compares the whole trial with each subgroup alone", () => {
    const words = describeSubgroups(
      family([["high_risk", "High risk", 0.7363], ["low_risk", "Low risk", 0.2947]], 0.8133),
      [HIGH, LOW],
      0.05,
    );
    expect(words.setup).toContain("3,000 trials");
    expect(words.setup).toContain("2 kinds of patients");
    expect(words.headline).toBe(
      "With all the patients together, about 81 of 100 trials like this one would detect the " +
        "difference. In each subgroup alone, fewer would.",
    );
    const text = all(words);
    expect(text).toContain(
      "High risk: the treatment lowers the risk from 30% to 15%. With these 200 patients alone, " +
        "about 74 of 100 trials like this one would detect it.",
    );
    expect(text).toContain("about 29 of 100");
    expect(text).toContain("does not show that the treatment does nothing there");
    expect(text).toContain("p-value is below 0.05");
  });

  it("uses the id when a subgroup has no label", () => {
    const words = describeSubgroups(family([["high_risk", "", 0.74]], 0.74), [HIGH], 0.05);
    expect(all(words)).toContain("high_risk: the treatment lowers");
    expect(words.setup).toContain("one kind of patient");
    expect(words.headline).not.toContain("fewer would");
    expect(all(words)).not.toContain("does not show");
  });

  it("does not speak of detecting a difference that does not exist", () => {
    const text = all(describeSubgroups(family([["none", "A", 0.057]], 0.057), [NONE], 0.05));
    expect(text).toContain("the treatment does nothing, and the risk is 20% in both groups");
    expect(text).toContain("false alarm");
    expect(text).not.toMatch(/would detect/);
  });

  it("explains a trial where only some subgroups have an effect", () => {
    const words = describeSubgroups(
      family([["high_risk", "High", 0.7327], ["none", "None", 0.0573]], 0.4423),
      [HIGH, NONE],
      0.05,
    );
    expect(words.headline).toContain("about 44 of 100 trials like this one would find a “significant”");
    expect(words.headline).not.toContain("fewer would");
    expect(all(words)).toContain("only in some of the subgroups");
  });

  it("explains opposite effects that cancel out", () => {
    const text = all(
      describeSubgroups(
        family([["high_risk", "High", 0.9567], ["harmed", "Harmed", 0.9553]], 0.044),
        [HIGH, HARMED],
        0.05,
      ),
    );
    expect(text).toContain("Harmed: the treatment raises the risk from 15% to 30%");
    expect(text).toContain("cancel out");
  });

  it("has no false alarms to explain when no trial was significant", () => {
    const zero = { id: "z", totalN: 200, controlRisk: 0, interventionRisk: 0 };
    const text = all(describeSubgroups(family([["z", "Z", 0]], 0), [zero], 0.05));
    expect(text).toContain("none of the simulated trials would find a “significant” difference");
    expect(text).not.toContain("false alarm");
  });
});

describe("describeCluster", () => {
  const PLAN = { controlRisk: 0.2, interventionRisk: 0.1, alpha: 0.05, targetPower: 0.8 };

  function size(design_effect: number, clusters_per_arm: number): ClusterSampleSizeResponse {
    return {
      individual_n_per_arm_unrounded: 196.222,
      design_effect,
      cluster_adjusted_n_per_arm_unrounded: 196.222 * design_effect,
      n_per_arm_cluster_adjusted: 391,
      clusters_per_arm,
      formula: "design_effect_1_plus_m_minus_1_icc",
    };
  }

  function cluster(
    [unadjusted, adjusted, tTest]: [number, number, number],
    [control_clusters, intervention_clusters]: [number, number] = [4, 4],
    type = "fixed",
  ): ClusterResponse {
    return {
      manifest: MANIFEST,
      design: {
        control_clusters,
        intervention_clusters,
        mean_cluster_size: 100,
        icc: 0.01,
        size_distribution: { type, sd: null, min: 1, max: null },
      },
      summary: {
        mean_cer: 0.2,
        mean_eer: 0.1,
        mean_design_effect: 1.99,
        mean_cluster_level_difference: 0.1,
        power_unadjusted_chi_square: unadjusted,
        power_adjusted_chi_square: adjusted,
        power_cluster_level_difference: tTest,
      },
      notes: [],
    };
  }

  it("gives the two valid analyses as a range, and what the formula asks for", () => {
    const words = describeCluster(size(1.99, 4), cluster([0.924, 0.8046, 0.6576]), PLAN);
    expect(words.setup).toContain("4 in the control group and 4 in the treatment group");
    expect(words.setup).toContain("with 100 patients in each cluster");
    expect(words.setup).toContain("lowers the risk of the event (a stroke, for example) from 20% to 10%");
    expect(words.headline).toBe(
      "Between 66 and 80 of 100 trials like this one would detect the difference, depending on " +
        "the analysis. To reach 80 of 100, the formula asks for 4 clusters in each group.",
    );
    const text = all(words);
    expect(text).toContain("1.99 times as many patients");
    expect(text).toContain("ignores the clusters would show about 92 of 100");
    expect(text).toContain("false alarms");
    // The design has the clusters that the formula asks for, and the t-test still falls short.
    expect(text).toContain("plan for more clusters than the formula asks for");
  });

  it("does not give a range when both analyses agree, nor blame the formula", () => {
    const words = describeCluster(size(5.95, 12), cluster([0.98, 0.801, 0.7988], [12, 12]), PLAN);
    expect(words.headline).toContain("About 80 of 100 trials like this one would detect");
    expect(all(words)).not.toContain("plan for more clusters");
  });

  it("does not blame the formula when the design has fewer clusters than it asks for", () => {
    const text = all(describeCluster(size(5.95, 12), cluster([0.81, 0.37, 0.3]), PLAN));
    expect(text).toContain("the formula asks for 12 clusters");
    expect(text).not.toContain("plan for more clusters");
  });

  it("does not warn about ignoring clusters whose patients are not alike", () => {
    const text = all(describeCluster(size(1, 2), cluster([0.9776, 0.9776, 0.9108]), PLAN));
    expect(text).toContain("as many patients as a trial that assigns them one by one");
    expect(text).not.toMatch(/ignores the clusters|times as many/);
  });

  it("says about when the cluster sizes vary", () => {
    const words = describeCluster(
      size(1.99, 4),
      cluster([0.9, 0.8, 0.7], [4, 4], "lognormal"),
      PLAN,
    );
    expect(words.setup).toContain("with about 100 patients in each cluster");
  });
});

describe("describePrePost", () => {
  const SIZE: ClusterPrePostSampleSizeResponse = {
    n_per_arm_unrounded: 748.472,
    n_per_arm: 749,
    clusters_per_arm: 8,
    formula: "historical_pre_post_cluster",
  };

  function prePost(change: number, followUp: number): ClusterPrePostResponse {
    return {
      manifest: MANIFEST,
      design: {
        control_clusters: 4,
        intervention_clusters: 4,
        mean_cluster_size: 100,
        icc: 0.01,
        pre_post_correlation: 0.5,
        baseline_event_probability: 0.2,
      },
      summary: {
        mean_baseline_cer: 0.2,
        mean_baseline_eer: 0.2,
        mean_followup_cer: 0.2,
        mean_followup_eer: 0.1,
        mean_did: 0.1,
        power_change_score: change,
        power_followup_only: followUp,
        truncated_rate_fraction: 0,
      },
      warnings: [],
      notes: [],
    };
  }

  it("says when the earlier measurement makes the trial worse", () => {
    const words = describePrePost(SIZE, prePost(0.4598, 0.6656), 0.8);
    expect(words.headline).toBe(
      "Comparing each cluster with itself, about 46 of 100 trials like this one would detect " +
        "the difference. Using only the results after the treatment, about 67 of 100 would.",
    );
    expect(all(words)).toContain("makes the trial worse");
    expect(all(words)).toContain("the formula asks for 8 clusters in each group");
  });

  it("says when it helps, and when it changes little", () => {
    expect(all(describePrePost(SIZE, prePost(0.5346, 0.4936), 0.8))).toContain("helps");
    const same = all(describePrePost(SIZE, prePost(1, 0.9988), 0.8));
    expect(same).toContain("about the same");
    expect(same).toContain("all of the simulated trials would detect the difference");
  });
});
