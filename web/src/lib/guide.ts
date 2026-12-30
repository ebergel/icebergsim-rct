// Text of the help page: a guide for each page and the glossary.
// What the "try this" lines promise was checked against the engine with the pages' starting
// values and seed 12345; no result is stored here.

export type PageKey =
  | "quick"
  | "imperfections"
  | "sample-size"
  | "stopping"
  | "subgroups"
  | "cluster";

export interface PageGuide {
  key: PageKey;
  name: string; // the text of the page's tab
  question: string;
  steps: string;
  lookAt: string;
  tryThis: string;
}

export const PAGE_GUIDES: PageGuide[] = [
  {
    key: "quick",
    name: "Quick Trial",
    question: "How often would a trial like this one find the truth?",
    steps:
      "Pick an example, or enter the number of patients and the risk of the event in each group, " +
      "and run the simulation.",
    lookAt:
      "The result in words comes first. The cards and charts below it give the same result in " +
      "numbers.",
    tryThis:
      "Run “A trial of the right size” and then “A trial that is too small”. The treatment is the " +
      "same, but with fewer patients most trials miss it.",
  },
  {
    key: "imperfections",
    name: "Trial Goes Badly",
    question: "What happens when patients drop out or do not take their treatment?",
    steps:
      "Pick an example, or set the problems of each group. The app simulates the trial twice: as " +
      "planned, and with the problems.",
    lookAt:
      "How many trials detect the difference as planned, and how many still do with the problems.",
    tryThis:
      "Run “Patients do not take the treatment”. The treatment is as good as before, but the " +
      "measured difference shrinks.",
  },
  {
    key: "sample-size",
    name: "Sample Size & Power",
    question: "How many patients does the trial need?",
    steps:
      "Enter the risk you expect in each group and the power you want: the chance of detecting " +
      "the difference.",
    lookAt:
      "Total N is the number of patients, both groups together. The chart shows how power grows " +
      "with more patients.",
    tryThis:
      "Change the intervention event risk from 0.1 to 0.15. The difference is half as large, and " +
      "the trial needs more than four times as many patients.",
  },
  {
    key: "stopping",
    name: "Stopping Rules",
    question: "Can the trial stop early without giving more false alarms?",
    steps:
      "Choose a stopping rule and how many times to look at the data before the end. Tick the " +
      "Type I error box to count the false alarms too.",
    lookAt:
      "“Stopped early” is the share of trials that ended before the plan. “Type I incl. stops” is " +
      "the share of false alarms.",
    tryThis:
      "Tick the Type I error box and run the Peto rule. Then choose Custom thresholds, with 0.05, " +
      "0.05, 0.05 for the looks and 0.05 for the end. False alarms become more than twice as " +
      "frequent.",
  },
  {
    key: "subgroups",
    name: "Risk Subgroups",
    question: "What can the trial say about each kind of patient?",
    steps:
      "Describe each kind of patient: how many there are, and their risk with and without the new " +
      "treatment.",
    lookAt:
      "The Power column: one row for each subgroup, and a last row for all the patients together.",
    tryThis:
      "Run the page as it opens. The treatment halves the risk in both subgroups, yet most trials " +
      "miss it in the low-risk one. Missing it there does not mean that it fails there.",
  },
  {
    key: "cluster",
    name: "Cluster Trials",
    question: "What changes when whole hospitals or villages are assigned, not single patients?",
    steps:
      "Enter how many clusters each group has, how many patients each cluster has, and how alike " +
      "the patients of one cluster are (ICC).",
    lookAt:
      "“Clusters per arm” is how many each group needs. In the table of analyses, the unadjusted " +
      "one ignores the clusters, so its power is misleading.",
    tryThis:
      "Change the ICC from 0.01 to 0.05. Each group now needs three times as many clusters.",
  },
];

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

// In alphabetical order. A term gives its abbreviation in parentheses, as the results show it.
export const GLOSSARY: GlossaryEntry[] = [
  {
    term: "Absolute risk reduction (ARR)",
    meaning:
      "The control group's event rate minus the treatment group's. An ARR of 0.1 means 10 fewer " +
      "events per 100 patients.",
  },
  {
    term: "Alpha",
    meaning:
      "The limit below which a p-value is called “significant”, usually 0.05. It is also about how " +
      "often a useless treatment looks significant.",
  },
  {
    term: "Arm",
    meaning: "One of the groups of a trial: the control arm or the intervention arm.",
  },
  {
    term: "CER and EER",
    meaning:
      "The event rates of the two groups: control event rate and experimental event rate. The " +
      "experimental group is the one that receives the treatment.",
  },
  {
    term: "Cluster",
    meaning:
      "A whole group of people, such as a hospital, a school or a village, assigned together to " +
      "the same treatment.",
  },
  {
    term: "Confidence interval (CI)",
    meaning:
      "A range that shows how much a result could vary by chance. In this app, the 95% CI is the " +
      "range that contains the results of 95 of 100 simulated trials. A real trial has to " +
      "estimate its interval from its own data.",
  },
  {
    term: "Control group",
    meaning:
      "The patients who receive the usual treatment, a placebo or no treatment, to compare with.",
  },
  {
    term: "Crossover",
    meaning: "When patients receive the treatment of the other group instead of their own.",
  },
  {
    term: "Design effect",
    meaning:
      "How many times more patients a trial needs because it assigns clusters and not single " +
      "patients. 2 means twice as many.",
  },
  {
    term: "Difference in differences (DiD)",
    meaning:
      "How much more the event rate fell in the treatment group than in the control group, from " +
      "before the treatment to after it. A positive number favors the treatment.",
  },
  {
    term: "Event",
    meaning:
      "What the trial counts in each patient, such as a stroke, an infection or a death. In this " +
      "app each patient either has it or not, and having it is bad.",
  },
  {
    term: "Forest plot",
    meaning:
      "A chart with one line for each subgroup. The mark is the average relative risk and the line " +
      "is its 95% CI. The dashed line at 1 means no difference.",
  },
  {
    term: "Information fraction",
    meaning:
      "The part of the planned patients already analyzed when the trial looks at its data. 50% is " +
      "halfway.",
  },
  {
    term: "Intention to treat",
    meaning:
      "Counting patients in the group they were assigned to, even if they did not take that " +
      "treatment. This app always does so. Patients who drop out are not counted at all.",
  },
  {
    term: "Interim look",
    meaning: "An analysis of the data before the planned end, to decide if the trial should stop.",
  },
  {
    term: "Intervention",
    meaning: "The treatment being tested: a drug, an operation, a vaccine or a way of giving care.",
  },
  {
    term: "Intra-cluster correlation (ICC)",
    meaning:
      "How alike the patients of one cluster are. 0 means no more alike than any two patients. The " +
      "higher it is, the more clusters the trial needs.",
  },
  {
    term: "Monte Carlo standard error (MCSE)",
    meaning:
      "How much a simulated number usually changes if you simulate again with another seed. More " +
      "simulations make it smaller.",
  },
  {
    term: "Noncompliance",
    meaning: "When patients do not take the treatment they were assigned.",
  },
  {
    term: "Number needed to harm (NNH)",
    meaning: "How many patients must be treated for one extra event to happen.",
  },
  {
    term: "Number needed to treat (NNT)",
    meaning: "How many patients must be treated to prevent one event. Smaller is better.",
  },
  {
    term: "P-value",
    meaning:
      "How often chance alone would give a difference at least as large as the one measured, if the " +
      "treatment did nothing. It is not the probability that the treatment works.",
  },
  {
    term: "Power",
    meaning:
      "The chance that the trial detects a difference that really exists. A power of 80% means " +
      "that 20 of 100 such trials would miss it.",
  },
  {
    term: "Randomized trial",
    meaning:
      "A study that decides by chance who receives each treatment, so that the groups differ only " +
      "by chance and by the treatment.",
  },
  {
    term: "Relative risk (RR)",
    meaning:
      "The treatment group's event rate divided by the control group's. 1 means no difference; 0.5 " +
      "means half the risk.",
  },
  {
    term: "Relative risk reduction (RRR)",
    meaning:
      "The share of the control group's risk that the treatment removes. From 20% to 10% is an RRR " +
      "of 50%.",
  },
  {
    term: "Seed",
    meaning:
      "The starting number for the computer's random draws. The same seed and the same inputs " +
      "always give the same result.",
  },
  {
    term: "Significant",
    meaning:
      "Said of a result whose p-value is below alpha. It does not mean large, important or certain.",
  },
  {
    term: "Subgroup",
    meaning: "The patients of a trial who share a feature, such as a high risk of the event.",
  },
  {
    term: "Type I error",
    meaning: "A false alarm: a treatment that does nothing gives a significant result.",
  },
  {
    term: "Type II error",
    meaning:
      "A miss: the treatment works, but the trial does not detect it. More power means fewer " +
      "misses.",
  },
];
