// "What if the trial goes badly?" (SPEC §17.2): configure a two-arm trial plus per-arm
// imperfections, simulate the ideal and pragmatic scenarios concurrently, and compare the
// server-reported operating characteristics side by side. All statistics come from the
// engine; the only client-side arithmetic is the labeled, display-only Δ (pragmatic − ideal).

import { useEffect, useState, type RefObject } from "react";
import { api, ApiValidationError } from "../api";
import { Advanced } from "../components/Advanced";
import { ExamplePicker } from "../components/ExamplePicker";
import { ImperfectionFieldset } from "../components/ImperfectionFields";
import { MessageList } from "../components/MessageList";
import { NumberField } from "../components/NumberField";
import { PlotlyChart } from "../components/PlotlyChart";
import { PLOT_MARGIN } from "../components/ResultPlots";
import { ResultInWords } from "../components/ResultInWords";
import { TechnicalDetails } from "../components/TechnicalDetails";
import {
  buildDefinition,
  buildPragmaticDefinition,
  IDEAL_IMPERFECTIONS,
  mapErrorsToFields,
  mapImperfectionErrors,
  type ImperfectionForm,
  type MappedErrors,
  type QuickTrialForm,
} from "../lib/definition";
import {
  exampleFor,
  IMPERFECTION_EXAMPLES,
  STARTING_IMPERFECTIONS,
  type ImperfectionInputs,
} from "../lib/examples";
import { fmt, fmtPercent } from "../lib/format";
import { HELP } from "../lib/help";
import { describeComparison, describeWarning } from "../lib/sentences";
import { useReveal } from "../lib/useReveal";
import type { ApiError, HistogramData, SimulationResponse, Summary } from "../types";

const MINUS = "−";

interface PageErrors {
  fields: MappedErrors["fields"];
  control: Partial<Record<keyof ImperfectionForm, string>>;
  intervention: Partial<Record<keyof ImperfectionForm, string>>;
  general: ApiError[];
}

const NO_ERRORS: PageErrors = { fields: {}, control: {}, intervention: {}, general: [] };

interface ScenarioPair {
  ideal: SimulationResponse;
  pragmatic: SimulationResponse;
}

// Results together with the inputs that produced them (the form may change afterwards).
interface CompletedRun extends ScenarioPair {
  inputs: ImperfectionInputs;
}

function hasProblems({ control, intervention }: ImperfectionInputs): boolean {
  return [control, intervention].some((arm) =>
    (Object.keys(arm) as (keyof ImperfectionForm)[]).some(
      (key) => arm[key] !== IDEAL_IMPERFECTIONS[key],
    ),
  );
}

// Display-only subtraction for the descriptive Δ column; no statistical test is implied.
function diff(ideal: number | null, pragmatic: number | null): number | null {
  return ideal === null || pragmatic === null ? null : pragmatic - ideal;
}

function fmtSigned(value: number | null, digits: number, suffix = ""): string {
  if (value === null) return "—";
  const sign = value < 0 ? MINUS : "+";
  return `${sign}${Math.abs(value).toFixed(digits)}${suffix}`;
}

interface RowSpec {
  label: string;
  get: (summary: Summary) => number | null;
  fmtValue: (value: number | null) => string;
  fmtDelta: (delta: number | null) => string;
}

function percentRow(label: string, get: RowSpec["get"]): RowSpec {
  return {
    label,
    get,
    fmtValue: (v) => fmtPercent(v),
    fmtDelta: (d) => fmtSigned(d === null ? null : d * 100, 1, " pts"),
  };
}

function plainRow(label: string, get: RowSpec["get"], digits = 3): RowSpec {
  return {
    label,
    get,
    fmtValue: (v) => fmt(v, digits),
    fmtDelta: (d) => fmtSigned(d, digits),
  };
}

const COMPARISON_ROWS: RowSpec[] = [
  percentRow("Power", (s) => s.power),
  percentRow("Control event rate (CER)", (s) => s.mean_cer),
  percentRow("Treatment event rate (EER)", (s) => s.mean_eer),
  plainRow("Absolute risk reduction (ARR)", (s) => s.mean_arr),
  plainRow("Relative risk (RR)", (s) => s.mean_rr),
  plainRow("Relative risk reduction (RRR)", (s) => s.mean_rrr),
  plainRow("Number needed to treat (NNT)", (s) => s.mean_nnt, 1),
];

// Presentation-only bin geometry, same convention as ResultPlots.tsx.
function binCenters(histogram: HistogramData): number[] {
  return histogram.counts.map(
    (_, i) => (histogram.bin_edges[i] + histogram.bin_edges[i + 1]) / 2,
  );
}

function binWidth(histogram: HistogramData): number {
  return histogram.bin_edges.length > 1
    ? histogram.bin_edges[1] - histogram.bin_edges[0]
    : 1;
}

export function TrialGoesBadly({ runOnOpen = false }: { runOnOpen?: boolean }) {
  const [inputs, setInputs] = useState<ImperfectionInputs>(STARTING_IMPERFECTIONS);
  const [results, setResults] = useState<CompletedRun | null>(null);
  const [errors, setErrors] = useState<PageErrors>(NO_ERRORS);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const { ref: resultsRef, revealNext } = useReveal(results);
  const { form } = inputs;

  const set = <K extends keyof QuickTrialForm>(key: K) => (value: QuickTrialForm[K]) =>
    setInputs((current) => ({ ...current, form: { ...current.form, [key]: value } }));

  useEffect(() => {
    if (!runOnOpen) return;
    revealNext();
    void run(STARTING_IMPERFECTIONS);
  }, [runOnOpen, revealNext]);

  function pickExample(key: string) {
    const example = IMPERFECTION_EXAMPLES.find((e) => e.key === key);
    if (!example) return;
    setInputs(example.inputs);
    revealNext();
    void run(example.inputs);
  }

  async function run(chosen: ImperfectionInputs) {
    setRunning(true);
    setErrors(NO_ERRORS);
    setFailure(null);
    // allSettled so that when BOTH scenarios fail validation, the imperfection-path
    // errors from the pragmatic run are merged rather than lost to whichever request
    // happened to reject first.
    const [idealResult, pragmaticResult] = await Promise.allSettled([
      api.simulate(buildDefinition(chosen.form)),
      api.simulate(
        buildPragmaticDefinition(chosen.form, chosen.control, chosen.intervention),
      ),
    ]);
    if (idealResult.status === "fulfilled" && pragmaticResult.status === "fulfilled") {
      setResults({
        ideal: idealResult.value,
        pragmatic: pragmaticResult.value,
        inputs: chosen,
      });
      setRunning(false);
      return;
    }
    setResults(null);
    const rejections = [idealResult, pragmaticResult].filter(
      (r): r is PromiseRejectedResult => r.status === "rejected",
    );
    const validationErrors = rejections
      .flatMap((r) => (r.reason instanceof ApiValidationError ? r.reason.errors : []))
      .filter(
        (error, index, all) =>
          all.findIndex((o) => o.code === error.code && o.path === error.path) === index,
      );
    const otherFailures = rejections.filter(
      (r) => !(r.reason instanceof ApiValidationError),
    );
    if (validationErrors.length > 0) {
      // Arm-imperfection paths first; whatever remains is mapped to the base fields,
      // and anything still unmapped lands in the general banner (first message wins
      // on duplicates from the two scenarios).
      const imperfection = mapImperfectionErrors(validationErrors);
      const base = mapErrorsToFields(imperfection.rest);
      setErrors({
        fields: base.fields,
        control: imperfection.control,
        intervention: imperfection.intervention,
        general: base.general,
      });
    }
    if (otherFailures.length > 0) {
      const reason = otherFailures[0].reason;
      setFailure(reason instanceof Error ? reason.message : String(reason));
    }
    setRunning(false);
  }

  return (
    <section>
      <ExamplePicker
        examples={IMPERFECTION_EXAMPLES}
        selected={exampleFor(IMPERFECTION_EXAMPLES, inputs)?.key}
        disabled={running}
        onPick={pickExample}
      />
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault();
          void run(inputs);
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
              help={HELP.untreatedRisk}
              value={form.untreatedRisk}
              onChange={(v) => set("untreatedRisk")(v ?? 0)}
              min={0}
              max={1}
              step={0.01}
              error={errors.fields.untreatedRisk}
            />
          </Advanced>
        </fieldset>
        <ImperfectionFieldset
          arm="Control"
          legend="Control arm imperfections"
          value={inputs.control}
          onChange={(control) => setInputs((current) => ({ ...current, control }))}
          errors={errors.control}
        />
        <ImperfectionFieldset
          arm="Intervention"
          legend="Intervention arm imperfections"
          value={inputs.intervention}
          onChange={(intervention) => setInputs((current) => ({ ...current, intervention }))}
          errors={errors.intervention}
        />
        <button type="submit" disabled={running} data-testid="run-button">
          {running ? "Simulating…" : "Run both scenarios"}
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
      {results && <Comparison {...results} resultsRef={resultsRef} />}
    </section>
  );
}

function Comparison({
  ideal,
  pragmatic,
  inputs,
  resultsRef,
}: CompletedRun & { resultsRef: RefObject<HTMLDivElement | null> }) {
  const powerDelta = diff(ideal.summary.power, pragmatic.summary.power);
  const idealHist = ideal.plots.arr_histogram;
  const pragmaticHist = pragmatic.plots.arr_histogram;

  return (
    <div data-testid="results" ref={resultsRef}>
      <ResultInWords
        words={describeComparison(ideal, pragmatic, inputs.form, hasProblems(inputs))}
        lesson={exampleFor(IMPERFECTION_EXAMPLES, inputs)?.lesson}
      />
      <div className="cards">
        <div className="card card-accent" data-testid="power-callout">
          <span className="card-title">Power under imperfections</span>
          <span className="card-value">
            Power: {fmtPercent(ideal.summary.power)} → {fmtPercent(pragmatic.summary.power)}{" "}
            (Δ {fmtSigned(powerDelta === null ? null : powerDelta * 100, 1, " points")})
          </span>
          <span className="card-detail">
            share of the simulated trials with a p-value below {pragmatic.manifest.alpha}: as
            planned → with the problems
          </span>
        </div>
      </div>

      <div className="table-wrap">
        <table data-testid="comparison-table">
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">Ideal</th>
              <th scope="col">Pragmatic</th>
              <th scope="col">Δ</th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.fmtValue(row.get(ideal.summary))}</td>
                <td>{row.fmtValue(row.get(pragmatic.summary))}</td>
                <td>{row.fmtDelta(diff(row.get(ideal.summary), row.get(pragmatic.summary)))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Averages over all simulated trials. Δ is the difference between the two columns; it is a
        description, not a statistical test.
      </p>

      <div className="plots">
        <figure>
          <h3>What the trials measured, as planned and with the problems</h3>
          <PlotlyChart
            testId="arr-comparison"
            data={[
              {
                type: "bar",
                x: binCenters(idealHist),
                y: idealHist.counts,
                width: binWidth(idealHist),
                name: "Ideal",
                opacity: 0.6,
                marker: { color: "#2563eb" },
              },
              {
                type: "bar",
                x: binCenters(pragmaticHist),
                y: pragmaticHist.counts,
                width: binWidth(pragmaticHist),
                name: "Pragmatic",
                opacity: 0.6,
                marker: { color: "#dc2626" },
              },
            ]}
            layout={{
              margin: PLOT_MARGIN,
              xaxis: { title: { text: "absolute risk reduction (ARR)" } },
              yaxis: { title: { text: "simulated trials" } },
              barmode: "overlay",
              bargap: 0.05,
              showlegend: true,
              legend: { orientation: "h", x: 0, y: 1, yanchor: "bottom" },
            }}
          />
          <figcaption>
            Blue shows the trials as planned; red shows them with the problems; the darker color
            is where both overlap. Each bar counts the trials that measured that difference. Right
            of 0, the treatment group had fewer events. When red sits further left than blue, the
            problems make the treatment look less useful than it is.
          </figcaption>
        </figure>
      </div>

      <MessageList
        kind="warning"
        messages={pragmatic.warnings.map((warning) =>
          describeWarning(warning, pragmatic.manifest.n_simulations),
        )}
        testId="pragmatic-warnings"
      />
      <MessageList kind="note" messages={pragmatic.notes} testId="pragmatic-notes" />
      <TechnicalDetails manifest={pragmatic.manifest} warnings={pragmatic.warnings} />
    </div>
  );
}
