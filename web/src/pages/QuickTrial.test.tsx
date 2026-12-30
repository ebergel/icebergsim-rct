import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiValidationError } from "../api";
import type { SimulationResponse } from "../types";
import { QuickTrial } from "./QuickTrial";

vi.mock("../api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../api")>();
  return {
    ...original,
    api: { ...original.api, simulate: vi.fn() },
  };
});

// Plotly needs a real WebGL canvas; in jsdom we only assert the charts are mounted.
vi.mock("../components/PlotlyChart", () => ({
  PlotlyChart: ({ testId }: { testId?: string }) => <div data-testid={testId} />,
}));

const { api } = await import("../api");
const simulate = vi.mocked(api.simulate);

const RESPONSE: SimulationResponse = {
  manifest: {
    input_hash: "a".repeat(64),
    random_seed: 12345,
    n_simulations: 5000,
    rng_algorithm: "PCG64",
    spec_version: "2.0.0-alpha.1",
    p_value_method: "likelihood_ratio",
    alpha: 0.05,
  },
  summary: {
    mean_cer: 0.2,
    mean_eer: 0.1,
    mean_arr: 0.1,
    mean_rr: 0.5,
    mean_rrr: 0.5,
    median_arr: 0.1,
    ci95_arr_empirical: [0.03, 0.17],
    ci95_rr_empirical: [0.3, 0.82],
    power: 0.811,
    power_mcse: 0.0055,
    type_i_error: null,
    type_i_error_mcse: null,
    mean_nnt: 10.4,
    mean_nnh: null,
  },
  warnings: [],
  notes: [],
  plots: {
    rr_vs_p: { x: [0.5], y: [0.01], x_label: "rr", y_label: "p_value", alpha: 0.05 },
    arr_histogram: {
      bin_edges: [0, 0.1, 0.2],
      counts: [3, 2],
      n_defined: 5,
      n_undefined: 0,
      label: "arr",
    },
  },
};

const openTrialGoesBadly = vi.fn();

beforeEach(() => {
  openTrialGoesBadly.mockReset();
  simulate.mockReset();
});

describe("QuickTrial", () => {
  it("runs a simulation and renders summary cards, manifest, and plots", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));

    expect(await screen.findByTestId("results")).toBeInTheDocument();
    expect(screen.getByText("81.1%")).toBeInTheDocument(); // power card
    expect(screen.getByTestId("manifest")).toHaveTextContent("PCG64");
    expect(screen.getByTestId("manifest")).toHaveTextContent("seed 12345");
    expect(screen.getByTestId("rr-vs-p")).toBeInTheDocument();
    expect(screen.getByTestId("arr-histogram")).toBeInTheDocument();

    // The definition sent to the engine came from the form defaults.
    const sent = simulate.mock.calls[0][0] as Record<string, unknown>;
    expect(sent["mode"]).toBe("individual_binary");
    expect(sent["n_simulations"]).toBe(5000);
  });

  it("says what the result means, above the cards", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));

    const words = await screen.findByTestId("result-in-words");
    expect(words).toHaveTextContent(
      "About 81 of 100 trials like this one would detect the difference. " +
        "About 19 would miss it, although the treatment works.",
    );
    const cards = screen.getByTestId("summary-cards");
    expect(words.compareDocumentPosition(cards)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("keeps describing the trial that was run while the form is being edited", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));
    await screen.findByTestId("result-in-words");

    const risk = screen.getByLabelText("Intervention event risk");
    await userEvent.clear(risk);
    await userEvent.type(risk, "0.2");
    expect(screen.getByTestId("result-in-words")).toHaveTextContent("from 20% to 10%");
  });

  it("explains how to read each plot", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));
    await screen.findByTestId("results");

    expect(screen.getByText(/Each dot is a whole simulated trial/)).toHaveTextContent(
      "The dashed line is alpha (0.05)",
    );
    expect(screen.getByText(/Each bar counts/)).toBeInTheDocument();
  });

  it("folds the technical line away, with the engine's warning codes", async () => {
    simulate.mockResolvedValue({
      ...RESPONSE,
      warnings: ["zero_event_cell_replicates:7"],
    });
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));
    await screen.findByTestId("results");

    const details = screen.getByText("Technical details").closest("details");
    expect(details).not.toHaveAttribute("open");
    expect(details).toContainElement(screen.getByTestId("manifest"));
    expect(details).toHaveTextContent("zero_event_cell_replicates:7");
    expect(screen.getByText(/In 7 of the 5,000 simulated trials/)).toBeVisible();
  });

  it("fills the form and runs an example with one click", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByRole("button", { name: /too small/ }));

    expect(await screen.findByTestId("results")).toHaveTextContent(
      /Missing a difference does not prove that there is none/,
    );
    expect(screen.getByLabelText("Total sample size")).toHaveValue(100);
    expect(simulate).toHaveBeenCalledTimes(1);
    expect(simulate.mock.calls[0][0]).toMatchObject({ allocation: { total_n: 100 } });
    expect(screen.getByRole("button", { name: /too small/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("clears the previous example's lesson once the numbers are changed and run", async () => {
    simulate.mockResolvedValue(RESPONSE);
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByRole("button", { name: /too small/ }));
    await screen.findByTestId("lesson");

    const size = screen.getByLabelText("Total sample size");
    await userEvent.clear(size);
    await userEvent.type(size, "250");
    expect(screen.getByRole("button", { name: /too small/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    // Still true of the result on screen, until a new one replaces it.
    expect(screen.getByTestId("lesson")).toBeInTheDocument();
    await userEvent.click(screen.getByTestId("run-button"));
    await vi.waitFor(() => expect(screen.queryByTestId("lesson")).not.toBeInTheDocument());
  });

  it("offers the drop-out example, which lives on the other page", async () => {
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByRole("button", { name: /drop out/ }));
    expect(openTrialGoesBadly).toHaveBeenCalledTimes(1);
    expect(simulate).not.toHaveBeenCalled();
  });

  it("highlights the offending field on a 422 validation error", async () => {
    simulate.mockRejectedValue(
      new ApiValidationError([
        {
          type: "ValidationError",
          code: "probability_out_of_bounds",
          message: "arms.control.event_probability = 1.2 is outside [0, 1].",
          path: "arms.control.event_probability",
          details: {},
        },
      ]),
    );
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));

    const message = await screen.findByRole("alert");
    expect(message).toHaveTextContent("outside [0, 1]");
    expect(screen.getByLabelText("Control event risk")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(screen.queryByTestId("results")).not.toBeInTheDocument();
  });

  it("shows unmapped errors in the general banner", async () => {
    simulate.mockRejectedValue(
      new ApiValidationError([
        {
          type: "ValidationError",
          code: "derived_probability_out_of_bounds",
          message: "Derived p_lost = 1.2 is outside [0, 1].",
          path: "imperfections.control.lost_event_risk_ratio",
          details: {},
        },
      ]),
    );
    render(<QuickTrial onOpenTrialGoesBadly={openTrialGoesBadly} />);
    await userEvent.click(screen.getByTestId("run-button"));

    const banner = await screen.findByRole("alert");
    expect(banner).toHaveTextContent("imperfections.control.lost_event_risk_ratio");
    expect(banner).toHaveTextContent("Derived p_lost");
  });
});
