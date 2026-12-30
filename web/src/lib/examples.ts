// Ready-made examples: inputs that fill a form, and the plain-language lesson of the result.
// The lessons were checked against the engine (seed 12345); no result is stored here.

import {
  DEFAULT_FORM,
  IDEAL_IMPERFECTIONS,
  type ImperfectionForm,
  type QuickTrialForm,
} from "./definition";

export interface Example<Inputs> {
  key: string;
  title: string;
  description: string;
  lesson: string;
  inputs: Inputs;
}

export interface ImperfectionInputs {
  form: QuickTrialForm;
  control: ImperfectionForm;
  intervention: ImperfectionForm;
}

export const QUICK_EXAMPLES: Example<QuickTrialForm>[] = [
  {
    key: "right-size",
    title: "A trial of the right size",
    description: "400 patients. The treatment halves the risk, from 20% to 10%.",
    lesson:
      "This is the starting point. Most trials of this size detect the difference, but not all. " +
      "Compare it with the trial that is too small.",
    inputs: DEFAULT_FORM,
  },
  {
    key: "too-small",
    title: "A trial that is too small",
    description: "The same treatment, but only 100 patients.",
    lesson:
      "The treatment is just as good as in the trial of 400 patients, yet most of these trials " +
      "miss it. Missing a difference does not prove that there is none.",
    inputs: { ...DEFAULT_FORM, totalN: 100 },
  },
  {
    key: "does-nothing",
    title: "A treatment that does nothing",
    description: "400 patients. The risk is 20% in both groups.",
    lesson:
      "Even a useless treatment looks helpful, or harmful, in a few trials. Alpha sets how often " +
      "that happens. This is why one “significant” trial is not proof.",
    inputs: { ...DEFAULT_FORM, interventionRisk: DEFAULT_FORM.controlRisk },
  },
];

// Patients who skip the treatment keep the control group's risk: the simplest assumption.
const PLANNED_TRIAL: QuickTrialForm = {
  ...DEFAULT_FORM,
  untreatedRisk: DEFAULT_FORM.controlRisk,
};

// What the Trial Goes Badly page shows when it opens.
export const STARTING_IMPERFECTIONS: ImperfectionInputs = {
  form: PLANNED_TRIAL,
  control: { ...IDEAL_IMPERFECTIONS, lossProbability: 0.2 },
  intervention: {
    ...IDEAL_IMPERFECTIONS,
    lossProbability: 0.2,
    noncomplianceProbability: 0.3,
  },
};

export const IMPERFECTION_EXAMPLES: Example<ImperfectionInputs>[] = [
  {
    key: "both",
    title: "Both problems at once",
    description: "20% of the patients drop out, and 30% of the treatment group skip the treatment.",
    lesson:
      "The treatment is as good as planned, but the trial is not. Together, the two problems " +
      "make most trials miss a treatment that works.",
    inputs: STARTING_IMPERFECTIONS,
  },
  {
    key: "drop-out",
    title: "Patients drop out",
    description: "30% of the patients in each group leave before the end.",
    lesson:
      "Patients who leave are not counted, so the trial ends up smaller than planned. Here they " +
      "leave whatever their risk. If sicker patients leave more often, the measured difference " +
      "can also be wrong.",
    inputs: {
      form: PLANNED_TRIAL,
      control: { ...IDEAL_IMPERFECTIONS, lossProbability: 0.3 },
      intervention: { ...IDEAL_IMPERFECTIONS, lossProbability: 0.3 },
    },
  },
  {
    key: "not-taken",
    title: "Patients do not take the treatment",
    description: "30% of the treatment group never take it. Their risk stays at 20%.",
    lesson:
      "Every patient is still counted in the group they were assigned to (intention to treat). " +
      "The treatment group now includes untreated patients, so the measured difference shrinks.",
    inputs: {
      form: PLANNED_TRIAL,
      control: IDEAL_IMPERFECTIONS,
      intervention: { ...IDEAL_IMPERFECTIONS, noncomplianceProbability: 0.3 },
    },
  },
];

// The example that the current inputs correspond to, if they have not been changed.
export function exampleFor<Inputs>(
  examples: Example<Inputs>[],
  inputs: Inputs,
): Example<Inputs> | undefined {
  const wanted = JSON.stringify(inputs); // every edit spreads the old value, so key order is stable
  return examples.find((example) => JSON.stringify(example.inputs) === wanted);
}
