// Plain-language text for the results of the planning pages: Sample Size & Power, Stopping
// Rules, Risk Subgroups and Cluster Trials. As in sentences.ts, these are pure functions that
// word and round numbers from the API and the form; they never compute a statistic.

import type {
  ClusterPrePostResponse,
  ClusterPrePostSampleSizeResponse,
  ClusterResponse,
  ClusterSampleSizeResponse,
  PowerCurveResponse,
  SampleSizeResponse,
  StoppingResponse,
  SubgroupsResponse,
} from "../types";
import { fmtPercent } from "./format";
import {
  count,
  effectClause,
  effectOf,
  falseAlarmSentences,
  lowerFirst,
  outOf100,
  risk,
  setupSentence,
  trials,
  type Effect,
  type ResultWords,
  type Risks,
  type Scenario,
} from "./sentences";

// Differences in power smaller than this are not worth a sentence: chance in the simulation
// alone can produce them.
const NOTABLE_GAP = 0.03;

const ANY_DIRECTION = "whichever group did better";

function share(value: number): string {
  return lowerFirst(outOf100(value).some);
}

// --- Sample Size & Power ------------------------------------------------------------------------

export interface SampleSizePlan extends Risks {
  alpha: number;
  power: number;
  alternative: string;
  nSimulations: number;
}

export function describeSampleSize(
  size: SampleSizeResponse,
  plan: SampleSizePlan,
  curve: PowerCurveResponse | null,
  pragmaticCurve: PowerCurveResponse | null,
): ResultWords {
  const groups =
    size.n_control === size.n_intervention
      ? `${count(size.n_control)} in each group`
      : `${count(size.n_control)} in the control group and ${count(size.n_intervention)} in the ` +
        "treatment group";
  const planned = powerAt(curve, size.n_total);
  const withProblems = powerAt(pragmaticCurve, size.n_total);
  return {
    setup:
      "You want a trial that can detect this difference: the risk of the event (a stroke, for " +
      `example) is ${risk(plan.controlRisk)} in the control group and ` +
      `${risk(plan.interventionRisk)} in the treatment group.`,
    headline: `The trial needs ${count(size.n_total)} patients: ${groups}.`,
    details: [
      `This number comes from a formula. With that many patients, it expects ${share(plan.power)} ` +
        "trials like this one to detect the difference, which means that they end with a p-value " +
        `below ${plan.alpha}.`,
      ...(curve && planned !== null ? [simulatedSizes(curve, size.n_total, planned, plan)] : []),
      ...(plan.alternative === "two_sided"
        ? []
        : [
            "The formula used a one-sided test, which needs fewer patients. The simulation always " +
              "uses a two-sided test, so it usually detects the difference less often than the " +
              "formula expects.",
          ]),
      ...(withProblems === null
        ? [
            "The number assumes that every patient takes the treatment and is followed to the " +
              "end. If you expect patients to leave, the trial needs more.",
          ]
        : [costOfProblems(planned, withProblems)]),
    ],
  };
}

function powerAt(curve: PowerCurveResponse | null, totalN: number): number | null {
  return curve?.points.find((point) => point.total_n === totalN)?.power ?? null;
}

function simulatedSizes(
  curve: PowerCurveResponse,
  totalN: number,
  planned: number,
  { nSimulations }: SampleSizePlan,
): string {
  const smallest = curve.points[0];
  const smaller =
    smallest.total_n < totalN
      ? `; with ${count(smallest.total_n)}, ${share(smallest.power)}`
      : "";
  return (
    `The app also simulated ${count(nSimulations)} trials of each size. With ${count(totalN)} ` +
    `patients, ${share(planned)} detected the difference${smaller}.`
  );
}

function costOfProblems(planned: number | null, withProblems: number): string {
  const result = `With the problems you set, ${share(withProblems)} would detect it at that size.`;
  return planned !== null && planned - withProblems >= NOTABLE_GAP
    ? `${result} To reach the power you want, the trial needs more patients, or fewer problems.`
    : result;
}

// --- Stopping Rules -----------------------------------------------------------------------------

export function describeStopping(response: StoppingResponse, scenario: Scenario): ResultWords {
  const { plan, summary, manifest } = response;
  const effect = effectOf(scenario);
  return {
    setup:
      `${setupSentence(scenario, effect, manifest.n_simulations)} Each trial looked at its data ` +
      `${times(plan.n_interims)} before the planned end, ready to stop ${READY_TO_STOP[plan.stop_for] ?? "early"}.`,
    headline: stoppingHeadline(summary, effect),
    details: [
      ...stoppingLimits(plan, effect),
      ...(summary.proportion_stopped_any > 0 && plan.stop_for === "benefit_or_harm"
        ? [
            `${outOf100(summary.proportion_stopped_benefit).some} stopped because the treatment ` +
              `looked better, and ${share(summary.proportion_stopped_harm)} because it looked worse.`,
          ]
        : []),
      ...(summary.mean_fraction_at_stop === null
        ? []
        : [
            "The trials that stopped early did so, on average, after " +
              `${fmtPercent(summary.mean_fraction_at_stop, 0)} of the planned patients.`,
          ]),
      ...stoppingFalseAlarms(summary.type_i_error_including_stops, effect),
    ],
  };
}

const READY_TO_STOP: Record<string, string> = {
  benefit: "if the treatment looked better",
  harm: "if the treatment looked worse",
  benefit_or_harm: "if the treatment looked better or worse",
};

function times(n: number): string {
  if (n === 1) return "once";
  return n === 2 ? "twice" : `${n} times`;
}

function stoppingHeadline(summary: StoppingResponse["summary"], effect: Effect): string {
  const early = `${trials(summary.proportion_stopped_any)} would stop early.`;
  const total = summary.final_power_including_stops;
  if (effect !== "none") {
    return `${early} In total, ${share(total)} would detect the difference, early or at the end.`;
  }
  return (
    `${early} In total, ${share(total)} would find a “significant” difference, early or at the end.` +
    falseAlarm(total)
  );
}

function falseAlarm(power: number): string {
  return power > 0 ? " Each of those is a false alarm: the treatment does nothing." : "";
}

function stoppingLimits(plan: StoppingResponse["plan"], effect: Effect): string[] {
  const limits = plan.interim_p_thresholds;
  const same = limits.every((limit) => limit === limits[0]);
  const atLooks =
    limits.length === 1
      ? `${limits[0]} at the look`
      : same
        ? `${limits[0]} at every look`
        : `${limits.slice(0, -1).join(", ")} and ${limits[limits.length - 1]} at the looks`;
  const verb = effect === "none" ? "“Significant”" : "“Detect”";
  const minimum = plan.minimum_total_events;
  return [
    `${verb} means that the p-value was below the limit, ${ANY_DIRECTION}. With this rule the ` +
      `limits are ${atLooks}, and ${plan.final_p_threshold} at the end.`,
    ...(minimum === null
      ? []
      : [
          `No trial could stop before ${count(minimum)} events had happened, both groups together.`,
        ]),
  ];
}

function stoppingFalseAlarms(typeIError: number | null, effect: Effect): string[] {
  if (effect === "none") return [];
  if (typeIError === null) {
    return [
      "Every look gives chance one more opportunity to raise a false alarm. Tick the Type I error " +
        "box to see how many false alarms this rule allows.",
    ];
  }
  return [
    ...falseAlarmSentences(typeIError, effect),
    "Every look gives chance one more opportunity to raise a false alarm. That is why the limits " +
      "at the looks have to be strict.",
  ];
}

// --- Risk Subgroups -----------------------------------------------------------------------------

export interface SubgroupInputs extends Risks {
  totalN: number;
}

// `rows` are the form rows of the run, in the same order as the response's subgroups.
export function describeSubgroups(
  response: SubgroupsResponse,
  rows: SubgroupInputs[],
  alpha: number,
): ResultWords {
  const whole = response.aggregate.summary.power;
  const effects = rows.map(effectOf);
  const real = effects.filter((effect) => effect !== "none");
  const nothing = real.length === 0;
  const oneDirection =
    real.length === effects.length && effects.every((effect) => effect === effects[0]);
  const aloneIsWeaker =
    oneDirection &&
    rows.length > 1 &&
    response.subgroups.every(({ summary }) => summary.power < whole);
  const together = `With all the patients together, ${lowerFirst(trials(whole))} would`;

  return {
    setup:
      `You simulated ${count(response.manifest.n_simulations)} trials. ` +
      (rows.length === 1
        ? "Each one has only one kind of patient, so the whole trial and its subgroup are the same."
        : `Each one has ${rows.length} kinds of patients (the subgroups). It is analyzed for each ` +
          "kind alone, and for all the patients together."),
    headline: oneDirection
      ? `${together} detect the difference.` +
        (aloneIsWeaker ? " In each subgroup alone, fewer would." : "")
      : `${together} find a “significant” difference.${nothing ? falseAlarm(whole) : ""}`,
    details: [
      ...response.subgroups.map(({ id, label, summary }, i) =>
        subgroupSentence(label || id, rows[i], effects[i], summary.power),
      ),
      `${nothing ? "“Significant”" : "“Detect”"} means that the p-value is below ${alpha}, ` +
        `${ANY_DIRECTION}.`,
      ...mixtureSentence(effects),
      ...(aloneIsWeaker
        ? [
            "A subgroup has fewer patients than the whole trial, so it misses the difference more " +
              "often. Missing it in a subgroup does not show that the treatment does nothing there.",
          ]
        : []),
    ],
  };
}

function subgroupSentence(
  name: string,
  { totalN, controlRisk, interventionRisk }: SubgroupInputs,
  effect: Effect,
  power: number,
): string {
  const alone = `With these ${count(totalN)} patients alone, ${lowerFirst(trials(power))} would`;
  if (effect === "none") {
    return (
      `${name}: the treatment does nothing, and the risk is ${risk(controlRisk)} in both groups. ` +
      `${alone} find a “significant” difference${power > 0 ? ", by chance" : ""}.`
    );
  }
  return (
    `${name}: the treatment ${effect === "benefit" ? "lowers" : "raises"} the risk from ` +
    `${risk(controlRisk)} to ${risk(interventionRisk)}. ${alone} detect it.`
  );
}

function mixtureSentence(effects: Effect[]): string[] {
  if (effects.includes("benefit") && effects.includes("harm")) {
    return [
      "The treatment helps in some subgroups and does harm in others. With all the patients " +
        "together, these effects cancel out, at least in part.",
    ];
  }
  if (effects.includes("none") && effects.some((effect) => effect !== "none")) {
    return [
      "The treatment has an effect only in some of the subgroups. With all the patients together, " +
        "the trial measures a mixture.",
    ];
  }
  return [];
}

// --- Cluster Trials -----------------------------------------------------------------------------

export interface ClusterPlanInputs extends Risks {
  alpha: number;
  targetPower: number;
}

export function describeCluster(
  size: ClusterSampleSizeResponse,
  sim: ClusterResponse,
  plan: ClusterPlanInputs,
): ResultWords {
  const { design, summary, manifest } = sim;
  const about = design.size_distribution.type === "fixed" ? "" : "about ";
  return {
    setup:
      `You simulated ${count(manifest.n_simulations)} trials that assign whole clusters, such as ` +
      `hospitals or villages: ${count(design.control_clusters)} in the control group and ` +
      `${count(design.intervention_clusters)} in the treatment group, with ${about}` +
      `${count(design.mean_cluster_size)} patients in each cluster. ` +
      effectClause(plan, effectOf(plan)),
    headline:
      `${validAnalyses(sim)} To reach ${outOf100Target(plan.targetPower)}, the formula asks for ` +
      `${count(size.clusters_per_arm)} clusters in each group.`,
    details: [
      `“Detect” means that the p-value is below ${plan.alpha}, ${ANY_DIRECTION}. This count uses ` +
        "the two analyses that take the clusters into account.",
      ...designEffectSentences(size.design_effect, summary.power_unadjusted_chi_square),
      ...(formulaFallsShort(size, sim, plan)
        ? [
            "This design has the clusters that the formula asks for, but the analysis that compares " +
              "the average of each cluster still falls short. With few clusters, plan for more " +
              "clusters than the formula asks for.",
          ]
        : []),
    ],
  };
}

function outOf100Target(power: number): string {
  return `${Number((power * 100).toFixed(1))} of 100`;
}

function validAnalyses({ summary }: ClusterResponse): string {
  const [low, high] = [
    summary.power_adjusted_chi_square,
    summary.power_cluster_level_difference,
  ].sort((a, b) => a - b);
  const [from, to] = [Math.round(low * 100), Math.round(high * 100)];
  return from === to
    ? `${trials(low)} would detect the difference.`
    : `Between ${from} and ${to} of 100 trials like this one would detect the difference, ` +
        "depending on the analysis.";
}

function designEffectSentences(designEffect: number, unadjustedPower: number): string[] {
  if (designEffect <= 1) {
    return [
      "Here the clusters cost nothing: the trial needs as many patients as a trial that assigns " +
        "them one by one.",
    ];
  }
  return [
    "The patients of a cluster are alike, so each extra patient adds less information. This trial " +
      `needs ${Number(designEffect.toFixed(2))} times as many patients as a trial that assigns them ` +
      "one by one (the design effect).",
    `An analysis that ignores the clusters would show ${share(unadjustedPower)}, but do not trust ` +
      "it. It treats the patients of a cluster as if they were not alike, and that raises too many " +
      "false alarms.",
  ];
}

function formulaFallsShort(
  size: ClusterSampleSizeResponse,
  { design, summary }: ClusterResponse,
  { targetPower }: ClusterPlanInputs,
): boolean {
  const smallerGroup = Math.min(design.control_clusters, design.intervention_clusters);
  return (
    smallerGroup >= size.clusters_per_arm &&
    targetPower - summary.power_cluster_level_difference >= NOTABLE_GAP
  );
}

export function describePrePost(
  size: ClusterPrePostSampleSizeResponse,
  { summary }: ClusterPrePostResponse,
  targetPower: number,
): ResultWords {
  const { power_change_score: change, power_followup_only: followUp } = summary;
  return {
    setup:
      "In this second design, events are also counted in the same clusters before the treatment " +
      "starts, so that each cluster can be compared with itself.",
    headline:
      `Comparing each cluster with itself, ${lowerFirst(trials(change))} would detect the ` +
      `difference. Using only the results after the treatment, ${share(followUp)} would.`,
    details: [
      earlierMeasurement(change - followUp),
      `To reach ${outOf100Target(targetPower)} when each cluster is compared with itself, the ` +
        `formula asks for ${count(size.clusters_per_arm)} clusters in each group.`,
    ],
  };
}

function earlierMeasurement(gain: number): string {
  if (gain >= NOTABLE_GAP) {
    return (
      "Here the earlier measurement helps: a cluster's event rate before the treatment tells much " +
      "of what its rate would be afterwards."
    );
  }
  if (gain <= -NOTABLE_GAP) {
    return (
      "Here comparing each cluster with itself makes the trial worse. Chance affects both " +
      "measurements, and the earlier one does not predict the later one well enough to make up " +
      "for that."
    );
  }
  return "Here both analyses do about the same.";
}
