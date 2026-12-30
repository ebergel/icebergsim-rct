import { pValueTicks } from "../lib/format";
import type { SimulationResponse } from "../types";
import { PlotlyChart } from "./PlotlyChart";

// The titles are HTML headings, which wrap on a phone; Plotly's own titles are cut off there.
export const PLOT_MARGIN = { t: 30, r: 20, b: 45, l: 55 };

export function ResultPlots({ result }: { result: SimulationResponse }) {
  const scatter = result.plots.rr_vs_p;
  const histogram = result.plots.arr_histogram;

  // Plot data arrives ready-made from the server (SPEC §16); here we only draw.
  const points = scatter.x
    .map((x, i) => ({ x, y: scatter.y[i] }))
    .filter((p): p is { x: number; y: number } => p.x !== null && p.y !== null);

  const notDrawn = scatter.x.length - points.length;

  const binCenters = histogram.counts.map(
    (_, i) => (histogram.bin_edges[i] + histogram.bin_edges[i + 1]) / 2,
  );
  const binWidth =
    histogram.bin_edges.length > 1 ? histogram.bin_edges[1] - histogram.bin_edges[0] : 1;

  return (
    <div className="plots">
      <figure>
        <h3>Every simulated trial, one dot each</h3>
        <PlotlyChart
          testId="rr-vs-p"
          data={[
            {
              type: "scattergl",
              mode: "markers",
              x: points.map((p) => p.x),
              y: points.map((p) => p.y),
              marker: { size: 4, opacity: 0.45, color: "#2563eb" },
              name: "simulated trials",
            },
          ]}
          layout={{
            margin: PLOT_MARGIN,
            xaxis: { title: { text: "relative risk (RR)" } },
            yaxis: {
              title: { text: "p-value (log scale)" },
              type: "log",
              ...pValueTicks(points.map((p) => p.y)),
              automargin: true,
            },
            shapes: [
              {
                type: "line",
                xref: "paper",
                x0: 0,
                x1: 1,
                y0: scatter.alpha,
                y1: scatter.alpha,
                line: { color: "#dc2626", dash: "dash", width: 1.5 },
              },
            ],
            annotations: [
              {
                xref: "paper",
                x: 1,
                y: Math.log10(scatter.alpha),
                text: `alpha = ${scatter.alpha}`,
                showarrow: false,
                yanchor: "bottom",
                yshift: 3,
                xanchor: "right",
                font: { color: "#dc2626" },
              },
            ],
            showlegend: false,
          }}
        />
        <figcaption>
          Each dot is a whole simulated trial, not a patient. Left of 1, the treatment group had
          fewer events; right of 1, it had more. The lower the dot, the smaller the p-value. The
          dashed line is alpha ({scatter.alpha}): only the trials below it count as statistically
          significant.
          {notDrawn > 0 &&
            ` ${notDrawn.toLocaleString()} trials are not drawn, because their relative risk is not defined.`}
        </figcaption>
      </figure>
      <figure>
        <h3>How much the measured difference changes from trial to trial</h3>
        <PlotlyChart
          testId="arr-histogram"
          data={[
            {
              type: "bar",
              x: binCenters,
              y: histogram.counts,
              width: binWidth,
              marker: { color: "#0d9488" },
            },
          ]}
          layout={{
            margin: PLOT_MARGIN,
            xaxis: { title: { text: "absolute risk reduction (ARR)" } },
            yaxis: { title: { text: "simulated trials" } },
            bargap: 0.05,
            showlegend: false,
          }}
        />
        <figcaption>
          Each bar counts the simulated trials that measured that difference. Right of 0, the
          treatment group had fewer events; left of 0, it had more. The true risks are the same in
          every trial, so the spread comes from chance alone.
          {histogram.n_undefined > 0 &&
            ` ${histogram.n_undefined.toLocaleString()} trials are left out, because their difference is not defined.`}
        </figcaption>
      </figure>
    </div>
  );
}
