// Help for every form field: what it means in one or two plain sentences, and a typical value.
// The meanings were checked against the engine, not only against the field names.

const EVENT = "the event (a stroke, for example)";

export const HELP = {
  // --- the trial ---
  totalN:
    "How many patients the trial enrolls, both groups together. Smaller differences need more " +
    "patients. Typical: from 100 to several thousand.",
  interventionFraction:
    "The share of patients assigned to the treatment group. Typical: 0.5, half and half.",
  controlRisk:
    `The probability that a patient in the control group has ${EVENT} during the trial. 0.2 means ` +
    "20 of 100 patients. Typical: 0.05 to 0.3, taken from earlier studies.",
  interventionRisk:
    "The same probability in the treatment group. Lower than the control risk means the treatment " +
    "works, equal means it does nothing, higher means it does harm. Typical: 0.15 when the " +
    "control risk is 0.2.",
  untreatedRisk:
    "The probability of the event for patients who take neither treatment. It matters only when " +
    "some patients do not take their treatment (noncompliance). Typical: equal to the control " +
    "risk, or a little higher.",
  untreatedRiskUnused:
    "The probability of the event for patients who take neither treatment. On this page every " +
    "patient takes the assigned treatment, so it changes nothing. Typical: leave it as it is.",

  // --- analysis and simulation ---
  alpha:
    "The limit for calling a result “significant”: the p-value must be below it. It is also about " +
    "how often a useless treatment would look significant by chance. Typical: 0.05.",
  alphaUnused:
    "On this page alpha changes nothing: every stopping rule brings its own p-value limits, which " +
    "are listed with the result. Typical: leave it as it is.",
  nSimulations:
    "How many trials the computer runs. More trials give steadier numbers and take longer. " +
    "Typical: 5,000. Use at least 3,000 for numbers you will report.",
  nSimulationsCurve:
    "How many trials the computer runs for each point of the curve. More trials give steadier " +
    "numbers and take longer. Typical: 2,000 to 5,000.",
  randomSeed:
    "The starting number for the computer's random draws. The same seed with the same inputs " +
    "always gives the same result; leave it empty for new draws every time. Typical: any whole " +
    "number, such as 12345.",
  typeIError:
    "Also simulates the same trial with a treatment that does nothing, and counts how often it " +
    "looks significant by mistake. That mistake is called a type I error.",

  // --- things that go wrong, per group ---
  loss:
    "The share of patients in this group who leave before their outcome is known. They are not " +
    "counted in the analysis. Typical: 0.05 to 0.2.",
  lostRiskRatio:
    "The risk of the patients who leave, compared with the average risk of all patients on the " +
    "same treatment. 1 means the same; 2 means twice as high, as when sicker patients leave. " +
    "Typical: 1 to 2.",
  noncompliance:
    "The share of patients in this group who take neither treatment. They have the untreated " +
    "event risk, but they are still counted in this group. Typical: 0.1 to 0.3.",
  crossover:
    "The share of patients in this group who receive the other group's treatment. They are still " +
    "counted in this group. If a patient could have both problems, crossover is the one that " +
    "counts. Typical: 0 to 0.1.",
  ascertainment:
    "The probability that an event that really happened is recorded. 1 means that none is missed. " +
    "Typical: 0.9 to 1.",
  falsePositive:
    "The probability of recording an event for a patient who did not have one. Typical: 0 to 0.02.",

  // --- planning ---
  desiredPower:
    "The chance you want the trial to have of detecting the difference. 0.8 means 80 of 100 " +
    "trials. Typical: 0.8 or 0.9.",
  allocationRatio:
    "Patients in the treatment group for each patient in the control group. 2 means twice as many " +
    "receive the treatment. Typical: 1, equal groups.",
  alternative:
    "What the trial tries to show. Two-sided: a difference in either direction. One-sided: only a " +
    "difference in one direction, which needs fewer patients. This app has no non-inferiority " +
    "margin, so that option gives the same size as superiority. The simulated curve always uses " +
    "a two-sided test. Typical: two-sided.",
  pragmatic:
    "Adds a second curve for a trial with problems, such as patients who drop out or do not take " +
    "the treatment. You set the problems in the fields that appear.",

  // --- stopping early ---
  stoppingRule:
    "How small the p-value must be to stop the trial early. Peto: below 0.001 at every interim " +
    "look. Pocock: the same limit at every look. O'Brien-Fleming: very strict at first, less " +
    "strict later. Typical: O'Brien-Fleming.",
  nInterims:
    "How many times the data are analyzed before the planned end. The looks are equally spaced: " +
    "with 3, after 25%, 50% and 75% of the patients. Typical: 1 to 3.",
  stopFor:
    "Which results may stop the trial early: only when the treatment looks better, only when it " +
    "looks worse, or both. Typical: benefit or harm.",
  minimumTotalEvents:
    "The trial cannot stop early until this many events have happened, both groups together. " +
    "Typical: empty, which means no minimum.",
  interimThresholds:
    "The p-value limit at each interim look. The trial stops when its p-value is below the limit. " +
    "Typical: 0.0001, 0.004, 0.019 for three looks.",
  finalThreshold:
    "The p-value limit at the planned end, for the trials that did not stop early. " +
    "Typical: 0.043 after three looks.",
  typeIErrorStopping:
    "Also simulates the same trial with a treatment that does nothing, and counts how often it " +
    "looks significant at any look or at the end. Looking more often gives chance more " +
    "opportunities.",

  // --- subgroups ---
  subgroupId:
    "A short name for the computer. It must be different for every subgroup. Typical: high_risk.",
  subgroupLabel: "The name shown in the table and the chart. Typical: High risk.",
  subgroupN:
    "How many patients of this kind the trial enrolls, half in each treatment group. " +
    "Typical: 100 to 1,000.",
  subgroupControlRisk:
    `The probability that a patient of this subgroup has ${EVENT} without the new treatment. ` +
    "Typical: 0.3 for a high-risk subgroup, 0.1 for a low-risk one.",
  subgroupInterventionRisk:
    "The same probability with the new treatment. Typical: the same proportion below the control " +
    "risk in every subgroup, such as 0.15 for 0.3 and 0.05 for 0.1.",
  alphaShared:
    "The limit for calling a result “significant”, the same for every subgroup and for the " +
    "combined trial: the p-value must be below it. Typical: 0.05.",
  nSimulationsShared:
    "How many trials the computer runs for each subgroup, the same number for all. More trials " +
    "give steadier numbers. Typical: 3,000 or more.",

  // --- clusters ---
  controlClusters:
    "A cluster is a whole group, such as a hospital or a village, that is assigned together. This " +
    "is how many clusters receive the control. Typical: 10 to 30; very few clusters give " +
    "uncertain results.",
  interventionClusters:
    "How many whole clusters, such as hospitals or villages, receive the treatment. " +
    "Typical: 10 to 30, as many as in the control group.",
  meanClusterSize:
    "How many patients each cluster has, on average. Adding clusters usually helps more than " +
    "adding patients to each one. Typical: 20 to 200.",
  clusterSizeDistribution:
    "How much the clusters differ in size. Fixed: all the same. Poisson: small differences. " +
    "Negative binomial and log-normal: larger differences, which you set. Typical: fixed, to begin.",
  clusterSizeSd:
    "How far cluster sizes usually are from their average (the standard deviation, SD). " +
    "Typical: about half of the mean cluster size.",
  icc:
    "How alike the patients of one cluster are (intra-cluster correlation, ICC). 0 means no more " +
    "alike than any two patients; higher values mean that each extra patient adds less " +
    "information. Typical: 0.01 to 0.05.",
  prePost:
    "Also counts events in the same clusters before the treatment starts, so that each cluster can " +
    "be compared with itself.",
  baselineRisk:
    "The probability of the event before the treatment starts, the same in both groups. " +
    "Typical: equal to the control event risk.",
  prePostCorrelation:
    "How well a cluster's event rate before the treatment predicts its rate afterwards. 0 means " +
    "not at all, 1 means perfectly. Typical: 0.5 to 0.8.",
} as const;
