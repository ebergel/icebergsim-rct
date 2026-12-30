// Every field on all six pages must explain itself, and no page may show internal references.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";
import { ClusterTrials } from "./ClusterTrials";
import { QuickTrial } from "./QuickTrial";
import { RiskSubgroups } from "./RiskSubgroups";
import { SampleSizePower } from "./SampleSizePower";
import { StoppingRules } from "./StoppingRules";
import { TrialGoesBadly } from "./TrialGoesBadly";

vi.mock("../components/PlotlyChart", () => ({ PlotlyChart: () => null }));

interface PageCase {
  name: string;
  page: ReactElement;
  advanced: string[];
  fieldCount: number;
  reveal?: () => Promise<void>; // shows the fields that appear only on request
}

const PAGES: PageCase[] = [
  {
    name: "Quick Trial",
    page: <QuickTrial onOpenTrialGoesBadly={() => {}} />,
    advanced: ["Random seed", "Untreated event risk"],
    fieldCount: 9,
  },
  {
    name: "Trial Goes Badly",
    page: <TrialGoesBadly />,
    advanced: ["Random seed", "Untreated event risk"],
    fieldCount: 20,
  },
  {
    name: "Sample Size & Power",
    page: <SampleSizePower />,
    advanced: ["Random seed"],
    fieldCount: 22,
    reveal: () => userEvent.click(screen.getByTestId("pragmatic-toggle")),
  },
  {
    name: "Stopping Rules",
    page: <StoppingRules />,
    advanced: ["Random seed", "Untreated event risk", "Alpha"],
    fieldCount: 15,
    reveal: () => userEvent.selectOptions(screen.getByLabelText("Stopping rule"), "custom"),
  },
  {
    name: "Risk Subgroups",
    page: <RiskSubgroups />,
    advanced: ["Random seed", "Untreated event risk"],
    fieldCount: 14,
  },
  {
    name: "Cluster Trials",
    page: <ClusterTrials />,
    advanced: ["Random seed"],
    fieldCount: 15,
    reveal: async () => {
      await userEvent.click(screen.getByTestId("pre-post-toggle"));
      await userEvent.selectOptions(
        screen.getByLabelText("Cluster size distribution"),
        "lognormal",
      );
    },
  },
];

function controls(container: HTMLElement): (HTMLInputElement | HTMLSelectElement)[] {
  return [...container.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select")];
}

function nameOf(control: HTMLInputElement | HTMLSelectElement): string {
  return control.labels?.[0]?.textContent ?? "";
}

describe.each(PAGES)("$name", ({ page, advanced, fieldCount, reveal }) => {
  it("explains every field, with a typical value", async () => {
    const { container } = render(page);
    await reveal?.();
    expect(controls(container)).toHaveLength(fieldCount);

    for (const control of controls(container)) {
      const name = nameOf(control);
      expect(name).not.toBe("");
      const button = screen.getByRole("button", { name: `Help: ${name}`, hidden: true });
      expect(button).toHaveAttribute("type", "button");
      expect(button).toHaveAttribute("aria-expanded", "false");
      await userEvent.click(button);
      expect(button).toHaveAttribute("aria-expanded", "true");

      const help = document.getElementById(button.getAttribute("aria-controls") ?? "");
      expect(help, name).toHaveTextContent(/\w{3,}.*\./);
      if (control.type !== "checkbox") expect(help, name).toHaveTextContent(/Typical:/);
      // The help belongs to the field for screen readers too.
      expect(control.getAttribute("aria-describedby")).toContain(help?.id);
    }
  });

  it("keeps the less used fields under Advanced, closed at first", () => {
    const { container } = render(page);
    const sections = [...container.querySelectorAll("details")].filter(
      (d) => d.querySelector("summary")?.textContent === "Advanced",
    );
    expect(sections).toHaveLength(1);
    expect(sections[0]).not.toHaveAttribute("open");
    expect(controls(sections[0]).map(nameOf).sort()).toEqual([...advanced].sort());
  });

  it("shows no reference to the internal specification", async () => {
    const { container } = render(page);
    await reveal?.();
    for (const button of within(container).getAllByRole("button", { name: /^Help:/, hidden: true })) {
      await userEvent.click(button);
    }
    expect(container).not.toHaveTextContent(/SPEC|AXIOMS|§/);
  });
});

describe("the help control", () => {
  it("works from the keyboard and closes again", async () => {
    render(<QuickTrial onOpenTrialGoesBadly={() => {}} />);
    const button = screen.getByRole("button", { name: "Help: Alpha" });
    button.focus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByText(/limit for calling a result/)).toBeInTheDocument();
    await userEvent.keyboard(" ");
    expect(screen.queryByText(/limit for calling a result/)).not.toBeInTheDocument();
  });
});
