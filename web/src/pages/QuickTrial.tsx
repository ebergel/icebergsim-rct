// Quick two-arm trial simulation (SPEC §17.1): enter sample size, allocation, risks,
// alpha and simulation count; get power, effect measures, and per-replicate plots.

import { useState } from "react";
import { api, ApiValidationError } from "../api";
import { Advanced } from "../components/Advanced";
import { ExamplePicker, type ExampleChoice } from "../components/ExamplePicker";
import { CheckboxField } from "../components/Field";
import { NumberField } from "../components/NumberField";
import { downloadJson } from "../lib/download";
import { ResultInWords } from "../components/ResultInWords";
import { ResultPlots } from "../components/ResultPlots";
import { SummaryCards } from "../components/SummaryCards";
import { TechnicalDetails } from "../components/TechnicalDetails";
import {
  buildDefinition,
  DEFAULT_FORM,
  mapErrorsToFields,
  type MappedErrors,
  type QuickTrialForm,
} from "../lib/definition";
import { exampleFor, QUICK_EXAMPLES } from "../lib/examples";
import { HELP } from "../lib/help";
import { describeResult, type Scenario } from "../lib/sentences";
import { useReveal } from "../lib/useReveal";
import type { SimulationResponse } from "../types";

// A result together with the inputs that produced it, so the text stays true if the form changes.
interface CompletedRun {
  result: SimulationResponse;
  scenario: Scenario;
  lesson: string | undefined;
}

// This one needs the fields of the Trial Goes Badly page, so it opens that page.
const OTHER_PAGE_EXAMPLE: ExampleChoice = {
  key: "goes-badly",
  title: "Patients drop out or skip the treatment",
  description: "What happens to a well-planned trial. Opens “Trial Goes Badly”.",
};

const NO_ERRORS: MappedErrors = { fields: {}, general: [] };

export function QuickTrial({ onOpenTrialGoesBadly }: { onOpenTrialGoesBadly: () => void }) {
  const [form, setForm] = useState<QuickTrialForm>(DEFAULT_FORM);
  const [includeTypeI, setIncludeTypeI] = useState(false);
  const [completed, setCompleted] = useState<CompletedRun | null>(null);
  const [errors, setErrors] = useState<MappedErrors>(NO_ERRORS);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const { ref: resultsRef, revealNext } = useReveal(completed);

  async function downloadResult() {
    // Re-fetch with the raw per-replicate arrays included (SPEC §2.9 export shape),
    // reproducible because the same definition and seed are resubmitted.
    setDownloading(true);
    try {
      const response = await fetch(
        "/api/simulate?include_arrays=true" + (includeTypeI ? "&include_type_i_error=true" : ""),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildDefinition(form)),
        },
      );
      if (!response.ok) throw new Error(`download failed: ${response.status}`);
      downloadJson(await response.json(), "icebergsim_result.json");
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    } finally {
      setDownloading(false);
    }
  }

  const set = <K extends keyof QuickTrialForm>(key: K) => (value: QuickTrialForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function pickExample(key: string) {
    const example = QUICK_EXAMPLES.find((e) => e.key === key);
    if (!example) {
      onOpenTrialGoesBadly();
      return;
    }
    setForm(example.inputs);
    revealNext();
    void run(example.inputs);
  }

  async function run(inputs: QuickTrialForm) {
    setRunning(true);
    setErrors(NO_ERRORS);
    setFailure(null);
    try {
      const response = await api.simulate(buildDefinition(inputs), {
        includeTypeIError: includeTypeI,
      });
      setCompleted({
        result: response,
        scenario: inputs,
        lesson: exampleFor(QUICK_EXAMPLES, inputs)?.lesson,
      });
    } catch (error) {
      setCompleted(null);
      if (error instanceof ApiValidationError) {
        setErrors(mapErrorsToFields(error.errors));
      } else {
        setFailure(error instanceof Error ? error.message : String(error));
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <section>
      <ExamplePicker
        examples={[...QUICK_EXAMPLES, OTHER_PAGE_EXAMPLE]}
        selected={exampleFor(QUICK_EXAMPLES, form)?.key}
        disabled={running}
        onPick={pickExample}
      />
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault();
          void run(form);
        }}
      >
        <fieldset>
          <legend>Design</legend>
          <NumberField
            label="Total sample size"
            help={HELP.totalN}
            value={form.totalN}
            onChange={(v) => set("totalN")(v ?? 0)}
            min={2}
            step={2}
            error={errors.fields.totalN}
          />
          <NumberField
            label="Intervention fraction"
            help={HELP.interventionFraction}
            value={form.interventionFraction}
            onChange={(v) => set("interventionFraction")(v ?? 0)}
            min={0}
            max={1}
            step={0.05}
            error={errors.fields.interventionFraction}
          />
          <NumberField
            label="Control event risk"
            help={HELP.controlRisk}
            value={form.controlRisk}
            onChange={(v) => set("controlRisk")(v ?? 0)}
            min={0}
            max={1}
            step={0.01}
            error={errors.fields.controlRisk}
          />
          <NumberField
            label="Intervention event risk"
            help={HELP.interventionRisk}
            value={form.interventionRisk}
            onChange={(v) => set("interventionRisk")(v ?? 0)}
            min={0}
            max={1}
            step={0.01}
            error={errors.fields.interventionRisk}
          />
        </fieldset>
        <fieldset>
          <legend>Analysis & simulation</legend>
          <NumberField
            label="Alpha"
            help={HELP.alpha}
            value={form.alpha}
            onChange={(v) => set("alpha")(v ?? 0)}
            min={0}
            max={1}
            step={0.01}
            error={errors.fields.alpha}
          />
          <NumberField
            label="Simulations"
            help={HELP.nSimulations}
            value={form.nSimulations}
            onChange={(v) => set("nSimulations")(v ?? 0)}
            min={100}
            step={100}
            error={errors.fields.nSimulations}
          />
          <Advanced hasError={Boolean(errors.fields.randomSeed ?? errors.fields.untreatedRisk)}>
            <NumberField
              label="Random seed"
              help={HELP.randomSeed}
              value={form.randomSeed}
              onChange={set("randomSeed")}
              allowEmpty
              error={errors.fields.randomSeed}
            />
            <NumberField
              label="Untreated event risk"
              help={HELP.untreatedRiskUnused}
              value={form.untreatedRisk}
              onChange={(v) => set("untreatedRisk")(v ?? 0)}
              min={0}
              max={1}
              step={0.01}
              error={errors.fields.untreatedRisk}
            />
          </Advanced>
          <CheckboxField
            label="Also estimate Type I error (null simulation)"
            help={HELP.typeIError}
            checked={includeTypeI}
            onChange={setIncludeTypeI}
          />
        </fieldset>
        <button type="submit" disabled={running} data-testid="run-button">
          {running ? "Simulating…" : "Run simulation"}
        </button>
      </form>

      {errors.general.length > 0 && (
        <ul className="banner banner-error" role="alert">
          {errors.general.map((error) => (
            <li key={`${error.code}:${error.path}`}>
              <code>{error.path}</code> — {error.message}
            </li>
          ))}
        </ul>
      )}
      {failure && (
        <p className="banner banner-error" role="alert">
          {failure}
        </p>
      )}
      {completed && (
        <div data-testid="results" ref={resultsRef}>
          <ResultInWords
            words={describeResult(completed.result, completed.scenario)}
            lesson={completed.lesson}
          />
          <SummaryCards result={completed.result} scenario={completed.scenario} />
          <ResultPlots result={completed.result} />
          <TechnicalDetails
            manifest={completed.result.manifest}
            warnings={completed.result.warnings}
          />
          <button
            type="button"
            className="tab"
            onClick={() => void downloadResult()}
            disabled={downloading}
            data-testid="download-json"
          >
            {downloading ? "Preparing…" : "Download full result (JSON, with arrays)"}
          </button>
        </div>
      )}
    </section>
  );
}
