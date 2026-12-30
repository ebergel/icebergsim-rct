// Risk subgroup planning (SPEC §17.4, engine §12): define subgroups by baseline risk,
// simulate the family, and show per-subgroup + aggregate operating characteristics with a
// forest plot. All statistics come from the engine and are rendered verbatim; the aggregate
// row shows "—" for n (no client-side summing).

import { useState } from "react";
import { api, ApiValidationError } from "../api";
import { Advanced } from "../components/Advanced";
import { TextField } from "../components/Field";
import { MessageList } from "../components/MessageList";
import { NumberField } from "../components/NumberField";
import { PlotlyChart } from "../components/PlotlyChart";
import { ResultInWords } from "../components/ResultInWords";
import { TechnicalDetails } from "../components/TechnicalDetails";
import {
  buildSubgroupFamily,
  DEFAULT_SUBGROUP_ROWS,
  DEFAULT_SUBGROUP_SHARED,
  mapSubgroupErrors,
  type MappedSubgroupErrors,
  type SubgroupRowForm,
  type SubgroupSharedForm,
} from "../lib/definition";
import { fmt, fmtCi, fmtPercent } from "../lib/format";
import { HELP } from "../lib/help";
import { describeWarning } from "../lib/sentences";
import { describeSubgroups } from "../lib/planSentences";
import type { ForestRowT, SubgroupsResponse, Summary } from "../types";

// The answer with the inputs that produced it: the form may change afterwards.
interface CompletedRun {
  response: SubgroupsResponse;
  rows: SubgroupRowForm[];
  alpha: number;
}

const NO_ERRORS: MappedSubgroupErrors = { rows: {}, general: [] };

const SUBGROUP_COLOR = "#2563eb";
const AGGREGATE_COLOR = "#dc2626";

// One CI segment + one marker per forest row, both built directly from server values.
// No client arithmetic: the segment endpoints ARE rr_low/rr_high and the marker IS rr.
function forestTraces(rows: ForestRowT[]): unknown[] {
  const traces: unknown[] = [];
  for (const row of rows) {
    const color = row.is_aggregate ? AGGREGATE_COLOR : SUBGROUP_COLOR;
    if (row.rr_low !== null && row.rr_high !== null) {
      traces.push({
        type: "scatter",
        mode: "lines",
        x: [row.rr_low, row.rr_high],
        y: [row.label, row.label],
        line: { color, width: 2 },
        hoverinfo: "skip",
        showlegend: false,
      });
    }
    if (row.rr !== null) {
      traces.push({
        type: "scatter",
        mode: "markers",
        x: [row.rr],
        y: [row.label],
        marker: {
          color,
          size: row.is_aggregate ? 12 : 9,
          symbol: row.is_aggregate ? "diamond" : "circle",
        },
        name: row.label,
        showlegend: false,
      });
    }
  }
  return traces;
}

export function RiskSubgroups() {
  const [rows, setRows] = useState<SubgroupRowForm[]>(DEFAULT_SUBGROUP_ROWS);
  const [shared, setShared] = useState<SubgroupSharedForm>(DEFAULT_SUBGROUP_SHARED);
  const [results, setResults] = useState<CompletedRun | null>(null);
  const [errors, setErrors] = useState<MappedSubgroupErrors>(NO_ERRORS);
  const [running, setRunning] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const setSharedField =
    <K extends keyof SubgroupSharedForm>(key: K) =>
    (value: SubgroupSharedForm[K]) =>
      setShared((current) => ({ ...current, [key]: value }));

  const updateRow = (index: number, patch: Partial<SubgroupRowForm>) =>
    setRows((current) =>
      current.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );

  const addRow = () => {
    setRows((current) => {
      // Unique against existing ids, not just the current count, so add/remove
      // sequences never regenerate a duplicate id.
      let suffix = current.length + 1;
      while (current.some((row) => row.id === `subgroup_${suffix}`)) suffix += 1;
      return [
        ...current,
        {
          id: `subgroup_${suffix}`,
          label: "",
          totalN: 200,
          controlRisk: 0.2,
          interventionRisk: 0.1,
        },
      ];
    });
    // Row-indexed error highlights are stale once indices shift.
    setErrors(NO_ERRORS);
  };

  const removeRow = (index: number) => {
    setRows((current) => current.filter((_, i) => i !== index));
    setErrors(NO_ERRORS);
  };

  async function run() {
    setRunning(true);
    setErrors(NO_ERRORS);
    setFailure(null);
    try {
      const response = await api.subgroups(buildSubgroupFamily(shared, rows));
      setResults({ response, rows, alpha: shared.alpha });
    } catch (error) {
      setResults(null);
      if (error instanceof ApiValidationError) {
        setErrors(mapSubgroupErrors(error.errors));
      } else {
        setFailure(error instanceof Error ? error.message : String(error));
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <section>
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault();
          void run();
        }}
      >
        {rows.map((row, index) => {
          const rowErrors = errors.rows[index] ?? {};
          return (
            <fieldset key={index}>
              <legend>Subgroup {index + 1}</legend>
              <TextField
                label={`Subgroup ${index + 1} id`}
                help={HELP.subgroupId}
                value={row.id}
                onChange={(v) => updateRow(index, { id: v })}
                error={rowErrors.id}
              />
              <TextField
                label={`Subgroup ${index + 1} label`}
                help={HELP.subgroupLabel}
                value={row.label}
                onChange={(v) => updateRow(index, { label: v })}
                error={rowErrors.label}
              />
              <NumberField
                label={`Subgroup ${index + 1} total N`}
                help={HELP.subgroupN}
                value={row.totalN}
                onChange={(v) => updateRow(index, { totalN: v ?? 0 })}
                min={2}
                step={2}
                error={rowErrors.totalN}
              />
              <NumberField
                label={`Subgroup ${index + 1} control risk`}
                help={HELP.subgroupControlRisk}
                value={row.controlRisk}
                onChange={(v) => updateRow(index, { controlRisk: v ?? 0 })}
                min={0}
                max={1}
                step={0.01}
                error={rowErrors.controlRisk}
              />
              <NumberField
                label={`Subgroup ${index + 1} intervention risk`}
                help={HELP.subgroupInterventionRisk}
                value={row.interventionRisk}
                onChange={(v) => updateRow(index, { interventionRisk: v ?? 0 })}
                min={0}
                max={1}
                step={0.01}
                error={rowErrors.interventionRisk}
              />
              <button
                type="button"
                className="secondary"
                onClick={() => removeRow(index)}
                disabled={rows.length === 1}
                aria-label={`Remove subgroup ${index + 1}`}
              >
                Remove
              </button>
            </fieldset>
          );
        })}
        <button type="button" className="secondary" onClick={addRow} data-testid="add-subgroup">
          Add subgroup
        </button>
        <fieldset>
          <legend>Shared analysis &amp; simulation</legend>
          <NumberField
            label="Alpha"
            help={HELP.alphaShared}
            value={shared.alpha}
            onChange={(v) => setSharedField("alpha")(v ?? 0)}
            min={0}
            max={1}
            step={0.01}
          />
          <NumberField
            label="Simulations"
            help={HELP.nSimulationsShared}
            value={shared.nSimulations}
            onChange={(v) => setSharedField("nSimulations")(v ?? 0)}
            min={100}
            step={100}
          />
          <Advanced hasError={false}>
            <NumberField
              label="Random seed"
              help={HELP.randomSeed}
              value={shared.randomSeed}
              onChange={setSharedField("randomSeed")}
              allowEmpty
            />
            <NumberField
              label="Untreated event risk"
              help={HELP.untreatedRiskUnused}
              value={shared.untreatedRisk}
              onChange={(v) => setSharedField("untreatedRisk")(v ?? 0)}
              min={0}
              max={1}
              step={0.01}
            />
          </Advanced>
          <p className="muted fieldset-note">
            Every subgroup uses these same settings, so that they can be added up into one
            combined trial.
          </p>
        </fieldset>
        <button type="submit" disabled={running} data-testid="run-button">
          {running ? "Simulating…" : "Run subgroup planning"}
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
      {results && <Results {...results} />}
    </section>
  );
}

function summaryCells(summary: Summary) {
  return [
    fmtPercent(summary.power),
    fmtPercent(summary.mean_cer),
    fmtPercent(summary.mean_eer),
    `${fmt(summary.mean_arr)} ${fmtCi(summary.ci95_arr_empirical)}`,
    `${fmt(summary.mean_rr)} ${fmtCi(summary.ci95_rr_empirical)}`,
    fmt(summary.mean_rrr),
  ];
}

function Results({ response, rows, alpha }: CompletedRun) {
  const aggregateCells = summaryCells(response.aggregate.summary);

  return (
    <div data-testid="results">
      <ResultInWords words={describeSubgroups(response, rows, alpha)} />
      <div className="table-wrap">
        <table data-testid="subgroup-table">
          <thead>
            <tr>
              <th scope="col">Subgroup</th>
              <th scope="col">n (control / intervention)</th>
              <th scope="col">Power</th>
              <th scope="col">Mean CER</th>
              <th scope="col">Mean EER</th>
              <th scope="col">Mean ARR [95% CI]</th>
              <th scope="col">Mean RR [95% CI]</th>
              <th scope="col">Mean RRR</th>
            </tr>
          </thead>
          <tbody>
            {response.subgroups.map((row) => (
              <tr key={row.id}>
                <th scope="row">{row.label}</th>
                <td>
                  {row.n_control} / {row.n_intervention}
                </td>
                {summaryCells(row.summary).map((cell, i) => (
                  <td key={i}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr data-testid="aggregate-row">
              <th scope="row">
                <strong>Aggregate (combined trial)</strong>
              </th>
              {/* No client-side summing of arm sizes: the engine reports no aggregate n. */}
              <td>—</td>
              {aggregateCells.map((cell, i) => (
                <td key={i}>
                  <strong>{cell}</strong>
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="muted">
        The aggregate row adds up the patients and events of all subgroups in each simulated
        trial. It is not an average of the subgroup results.
      </p>

      <div className="plots">
        <figure>
          <PlotlyChart
            testId="forest"
            data={forestTraces(response.plots.forest.rows)}
            layout={{
              title: { text: "Relative risk by subgroup (forest plot)" },
              xaxis: { title: { text: "relative risk (RR, log scale)" }, type: "log" },
              yaxis: { autorange: "reversed", automargin: true },
              shapes: [
                {
                  type: "line",
                  x0: 1,
                  x1: 1,
                  yref: "paper",
                  y0: 0,
                  y1: 1,
                  line: { color: "#64748b", dash: "dash", width: 1.5 },
                },
              ],
              showlegend: false,
            }}
          />
          <figcaption>
            Each mark is the average relative risk of a subgroup, and its line contains the results of 95
            of 100 simulated trials. Left of the dashed line there were fewer events with the treatment. A
            line that crosses it means that trials of that size can point the wrong way. The red diamond is
            the whole trial.
          </figcaption>
        </figure>
      </div>

      <MessageList
        kind="warning"
        messages={response.warnings.map((warning) =>
          describeWarning(warning, response.manifest.n_simulations),
        )}
        testId="subgroup-warnings"
      />
      <MessageList kind="note" messages={response.notes} testId="subgroup-notes" />
      <TechnicalDetails manifest={response.manifest} />
    </div>
  );
}
