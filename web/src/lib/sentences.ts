// Plain-language text for a Quick Trial result. Pure functions over numbers the API returned
// and the risks the user entered: this file words them, rounds them and picks the sentence that
// applies. It never computes a statistic.

import type { SimulationResponse } from "../types";
import { fmt, fmtPercent } from "./format";

// The inputs of the run being described (not the live form, which may have changed since).
export interface Risks {
  controlRisk: number;
  interventionRisk: number;
}

export interface Scenario extends Risks {
  totalN: number;
}

export type Effect = "benefit" | "harm" | "none";

export interface ResultWords {
  setup: string;
  headline: string;
  details: string[];
}

export interface CardText {
  key: string;
  title: string;
  value: string;
  detail: string;
}

type Interval = [number | null, number | null];

export function effectOf({ controlRisk, interventionRisk }: Risks): Effect {
  if (controlRisk === interventionRisk) return "none";
  return interventionRisk < controlRisk ? "benefit" : "harm";
}

// A share of the simulated trials, and what is left, as counts out of 100.
export function outOf100(share: number): { some: string; rest: string } {
  if (share >= 1) return { some: "All", rest: "None" };
  if (share <= 0) return { some: "None", rest: "All" };
  const rounded = Math.round(share * 100);
  if (rounded >= 100) return { some: "More than 99 of 100", rest: "Fewer than 1" };
  if (rounded <= 0) return { some: "Fewer than 1 of 100", rest: "More than 99" };
  return { some: `About ${rounded} of 100`, rest: `About ${100 - rounded}` };
}

// A risk difference as events per 100 patients; positive means fewer with the treatment.
export function per100(difference: number | null): string | null {
  if (difference === null) return null;
  const size = magnitude(difference);
  if (size === "0.0") return "no more and no fewer";
  return `${size} ${difference > 0 ? "fewer" : "more"}`;
}

export function rangePer100([low, high]: Interval): string | null {
  if (low === null || high === null) return null;
  const [a, b] = [magnitude(low), magnitude(high)];
  if (a === "0.0" && b === "0.0") return null;
  if (low < 0 && high > 0) return `between ${a} more and ${b} fewer`;
  return low < 0 ? `between ${b} and ${a} more` : `between ${a} and ${b} fewer`;
}

export function describeResult(result: SimulationResponse, scenario: Scenario): ResultWords {
  const { summary, manifest } = result;
  const effect = effectOf(scenario);
  return {
    setup: setupSentence(scenario, effect, manifest.n_simulations),
    headline: headline(summary.power, effect, manifest.n_simulations),
    details: [
      ...significanceSentences(summary.power, effect, manifest.alpha),
      ...spreadSentences(summary.mean_arr, summary.ci95_arr_empirical),
      ...falseAlarmSentences(summary.type_i_error, effect),
    ],
  };
}

// The same trial simulated twice: as planned, and with the problems the user set.
export function describeComparison(
  ideal: SimulationResponse,
  pragmatic: SimulationResponse,
  scenario: Scenario,
  hasProblems: boolean,
): ResultWords {
  const effect = effectOf(scenario);
  const setup =
    `${setupSentence(scenario, effect, ideal.manifest.n_simulations)} You simulated them twice: ` +
    "first as planned, with everyone treated and followed (“Ideal”), and then with the problems " +
    "you set (“Pragmatic”).";
  if (!hasProblems) {
    return {
      setup,
      headline:
        "You set no problems, so both scenarios are the same trial and give the same result.",
      details: ["Pick an example above, or set a problem in one of the two groups."],
    };
  }
  const [before, after] = [ideal.summary, pragmatic.summary];
  const outcome =
    effect === "none" ? "find a “significant” difference" : "detect the difference";
  const falseAlarms =
    effect === "none" && (before.power > 0 || after.power > 0)
      ? " Every one of those is a false alarm: the treatment does nothing."
      : "";
  return {
    setup,
    headline:
      `As planned, ${lowerFirst(trials(before.power))} would ${outcome}. ` +
      `With these problems, ${lowerFirst(outOf100(after.power).some)} would.${falseAlarms}`,
    details: [
      meaningOfDetect(effect, ideal.manifest.alpha),
      ...measuredTwice(before.mean_arr, after.mean_arr),
      ...(after.power > before.power
        ? [
            "More trials crossing the limit is not good news here. Problems like these can make " +
              "the groups differ for reasons other than the treatment.",
          ]
        : []),
    ],
  };
}

export function trials(share: number): string {
  const { some } = outOf100(share);
  return share <= 0 || share >= 1
    ? `${some} of the simulated trials`
    : `${some} trials like this one`;
}

function measuredTwice(before: number | null, after: number | null): string[] {
  const [planned, actual] = [per100(before), per100(after)];
  if (planned === null || actual === null) {
    return ["The average difference between the groups could not be calculated in one scenario."];
  }
  return [
    `On average, the trials measured ${planned} events per 100 patients as planned, and ` +
      `${actual} with these problems.`,
  ];
}

export function setupSentence(
  scenario: Scenario,
  effect: Effect,
  nSimulations: number,
): string {
  return (
    `You simulated ${count(nSimulations)} trials with ${count(scenario.totalN)} patients each. ` +
    effectClause(scenario, effect)
  );
}

export function effectClause({ controlRisk, interventionRisk }: Risks, effect: Effect): string {
  const control = risk(controlRisk);
  const treated = risk(interventionRisk);
  switch (effect) {
    case "benefit":
      return `In all of them the treatment really works: it lowers the risk of the event (a stroke, for example) from ${control} to ${treated}.`;
    case "harm":
      return `In all of them the treatment really does harm: it raises the risk of the event (a stroke, for example) from ${control} to ${treated}.`;
    case "none":
      return `In all of them the treatment does nothing: the risk of the event (a stroke, for example) is ${control} in both groups.`;
  }
}

function headline(power: number, effect: Effect, nSimulations: number): string {
  const { some, rest } = outOf100(power);
  const unanimous = power <= 0 || power >= 1;
  const simulated = `${some} of the ${count(nSimulations)} simulated trials`;
  if (effect === "none") {
    return unanimous
      ? `${simulated} found a “significant” difference.`
      : `${some} trials like this one would still find a “significant” difference. ` +
          "Each of those is a false alarm, produced by chance alone.";
  }
  const although = `although the treatment ${effect === "benefit" ? "works" : "does harm"}`;
  if (power >= 1) return `${simulated} detected the difference.`;
  if (power <= 0) return `${simulated} detected the difference, ${although}.`;
  return `${some} trials like this one would detect the difference. ${rest} would miss it, ${although}.`;
}

function meaningOfDetect(effect: Effect, alpha: number): string {
  const verb = effect === "none" ? "“Significant”" : "“Detect”";
  return (
    `${verb} means that the trial ends with a p-value below ${alpha} (the limit you set as alpha), ` +
    "whichever group did better."
  );
}

function significanceSentences(power: number, effect: Effect, alpha: number): string[] {
  const meaning = meaningOfDetect(effect, alpha);
  if (effect === "none") return [meaning];
  return power >= 1
    ? [meaning, "This is the result of the simulation, not a guarantee for one real trial."]
    : [
        meaning,
        "Trials are usually planned so that at least 80 of 100 would detect the difference.",
      ];
}

function spreadSentences(meanArr: number | null, interval: Interval): string[] {
  const mean = per100(meanArr);
  if (mean === null) {
    return ["The average difference between the groups could not be calculated for these inputs."];
  }
  const average = `On average, the trials measured ${mean} events per 100 patients with the treatment.`;
  const range = rangePer100(interval);
  return range === null
    ? [average]
    : [
        `${average} But chance makes trials differ: 95 of 100 measured ${range}. ` +
          "A real trial is run once, and shows only one of those values.",
      ];
}

export function falseAlarmSentences(typeIError: number | null, effect: Effect): string[] {
  if (typeIError === null || effect === "none") return [];
  if (typeIError <= 0) {
    return [
      "If the treatment did nothing, none of the simulated trials would look significant.",
    ];
  }
  const { some } = outOf100(typeIError);
  return [
    `If the treatment did nothing, ${lowerFirst(some)} trials like this one would still look ` +
      "significant. That false alarm is called a type I error.",
  ];
}

// --- summary cards ------------------------------------------------------------------------------

export function cardTexts(result: SimulationResponse, scenario: Scenario): CardText[] {
  const { summary, manifest } = result;
  const effect = effectOf(scenario);
  const cards: CardText[] = [
    {
      key: "power",
      title: effect === "none" ? "False alarms" : "Power",
      value: fmtPercent(summary.power),
      detail:
        `Share of the simulated trials with a p-value below ${manifest.alpha}. ` +
        simulationError(summary.power, summary.power_mcse),
    },
  ];
  if (summary.type_i_error !== null) {
    cards.push({
      key: "type_i_error",
      title: "False alarms if it did nothing (type I error)",
      value: fmtPercent(summary.type_i_error),
      detail:
        "The same trial, simulated again with a treatment that does nothing: share with a " +
        `p-value below ${manifest.alpha}. ` +
        simulationError(summary.type_i_error, summary.type_i_error_mcse),
    });
  }
  const arr = per100(summary.mean_arr);
  cards.push(
    {
      key: "event_rates",
      title: "Event rates",
      value: `${fmtPercent(summary.mean_cer)} vs ${fmtPercent(summary.mean_eer)}`,
      detail:
        "Average share of patients who had the event: control group (CER) vs " +
        "treatment group (EER).",
    },
    {
      key: "arr",
      title: "Absolute risk reduction (ARR)",
      value: fmt(summary.mean_arr),
      detail:
        "Control rate minus treatment rate" +
        (arr === null ? "." : `: ${arr} events per 100 patients.`) +
        interval95(summary.ci95_arr_empirical),
    },
    {
      key: "rr",
      title: "Relative risk (RR)",
      value: fmt(summary.mean_rr),
      detail:
        "Treatment rate divided by control rate. 1 means no difference; below 1, fewer events " +
        `with the treatment.${interval95(summary.ci95_rr_empirical)}`,
    },
    {
      key: "rrr",
      title: "Relative risk reduction (RRR)",
      value: fmtPercent(summary.mean_rrr),
      detail:
        "Share of the control group's risk that the treatment removed (1 minus RR). " +
        "Negative means the risk went up.",
    },
    {
      key: "nnt",
      title: "Number needed to treat (NNT)",
      value: fmt(summary.mean_nnt, 1),
      detail: numberNeeded(
        "Patients treated to prevent one event",
        "better",
        summary.mean_nnt,
        effect !== "benefit",
      ),
    },
    {
      key: "nnh",
      title: "Number needed to harm (NNH)",
      value: fmt(summary.mean_nnh, 1),
      detail: numberNeeded(
        "Patients treated for each extra event",
        "worse",
        summary.mean_nnh,
        effect !== "harm",
      ),
    },
  );
  return cards;
}

function numberNeeded(
  meaning: string,
  direction: "better" | "worse",
  value: number | null,
  byChance: boolean,
): string {
  if (value === null) {
    return `${meaning}. Not defined here: the treatment did not look ${direction} in any simulated trial.`;
  }
  return (
    `${meaning}. Averaged only over the trials where the treatment looked ${direction}` +
    (byChance ? ", which here happens only by chance." : ".") +
    " Trials with a very small difference push this average up."
  );
}

function simulationError(share: number, mcse: number | null): string {
  if (mcse === null) return "";
  if (share <= 0 || share >= 1) {
    return "Every simulated trial gave the same answer, so the simulation cannot estimate its own error.";
  }
  return (
    `Monte Carlo standard error (MCSE): ±${(mcse * 100).toFixed(2)} points, the typical change ` +
    "if you simulate again with another seed."
  );
}

function interval95([low, high]: Interval): string {
  return low === null || high === null
    ? ""
    : ` 95 of 100 trials: ${low.toFixed(3)} to ${high.toFixed(3)}.`;
}

// --- engine warnings ----------------------------------------------------------------------------

const WARNING_WORDS: Record<string, string> = {
  zero_event_cell_replicates:
    "at least one group had no events at all. In those trials the relative risk is unstable, or " +
    "needs a small standard correction to exist, so read RR and RRR with care. It usually means " +
    "that the trial is too small, or the event too rare.",
  zero_denominator_replicates:
    "one group had no patients left to analyze. Those trials are left out of the averages and " +
    "never count as detecting a difference.",
};

export function describeWarning(warning: string, nSimulations: number): string {
  // "code:number", with the subgroup's id in front when the warning belongs to one.
  const match = warning.match(/^(.+: )?(\w+):([\d.]+)/);
  if (!match) return warning;
  const [, owner = "", code, value] = match;
  if (code === "latent_rates_truncated") return owner + clippedRates(Number(value));
  const words = WARNING_WORDS[code];
  if (!words) return warning;
  return `${owner}In ${count(Number(value))} of the ${count(nSimulations)} simulated trials, ${words}`;
}

// The share arrives rounded to four decimals, so a very small one reads as zero.
function clippedRates(share: number): string {
  const amount = share === 0 ? "Fewer than 0.01%" : `About ${risk(share)}`;
  return (
    `${amount} of the simulated cluster event rates fell below 0% or above 100% and were set to ` +
    "that limit. This makes the clusters differ from each other a little less than you asked for. " +
    "The results show what was really simulated."
  );
}

// --- wording helpers ----------------------------------------------------------------------------

export function count(value: number): string {
  return value.toLocaleString("en-US");
}

// 0.07 * 100 is 7.000000000000001 in floating point; two decimals are enough for a risk.
export function risk(value: number): string {
  return `${Number((value * 100).toFixed(2))}%`;
}

function magnitude(value: number): string {
  return Math.abs(value * 100).toFixed(1);
}

export function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
