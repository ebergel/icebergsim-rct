import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { App } from "./App";

vi.mock("./api", async (importOriginal) => {
  const original = await importOriginal<typeof import("./api")>();
  return {
    ...original,
    api: {
      ...original.api,
      meta: vi.fn(() => Promise.reject(new Error("offline"))),
      simulate: vi.fn(() => new Promise(() => {})),
    },
  };
});
vi.mock("./components/PlotlyChart", () => ({ PlotlyChart: () => null }));

const { api } = await import("./api");
const simulate = vi.mocked(api.simulate);

beforeEach(() => {
  simulate.mockClear();
});

it("opens Trial Goes Badly and runs it from the drop-out example, but not from the tab", async () => {
  render(<App />);
  await userEvent.click(screen.getByRole("button", { name: /drop out/ }));
  expect(screen.getByRole("button", { name: "Trial Goes Badly" })).toHaveClass("tab-active");
  expect(simulate).toHaveBeenCalledTimes(2);

  await userEvent.click(screen.getByRole("button", { name: "Quick Trial" }));
  await userEvent.click(screen.getByRole("button", { name: "Trial Goes Badly" }));
  expect(simulate).toHaveBeenCalledTimes(2);
});

it("links back to the IcebergSim home page from the header and the footer", () => {
  render(<App />);
  const header = within(screen.getByRole("banner")).getByRole("link", { name: "IcebergSim" });
  const footer = within(screen.getByRole("contentinfo")).getByRole("link", {
    name: "IcebergSim home",
  });
  for (const link of [header, footer]) {
    expect(link).toHaveAttribute("href", "https://icebergsim.com/");
    expect(link).not.toHaveAttribute("target");
  }
});

it("opens the help page, and comes back to the page as it was left", async () => {
  render(<App />);
  const patients = screen.getByLabelText("Total sample size");
  await userEvent.clear(patients);
  await userEvent.type(patients, "250");

  await userEvent.click(screen.getByRole("button", { name: "Help" }));
  expect(screen.getByRole("heading", { name: "Glossary" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Help" })).toHaveClass("tab-active");
  expect(screen.getByRole("button", { name: "Quick Trial" })).not.toHaveClass("tab-active");
  expect(patients).not.toBeVisible();

  await userEvent.click(screen.getByRole("button", { name: "Quick Trial" }));
  expect(screen.queryByRole("heading", { name: "Glossary" })).toBeNull();
  expect(screen.getByLabelText("Total sample size")).toBeVisible();
  expect(screen.getByLabelText("Total sample size")).toHaveValue(250);
});

it("opens every page from its guide on the help page", async () => {
  render(<App />);
  for (const name of [
    "Quick Trial",
    "Trial Goes Badly",
    "Sample Size & Power",
    "Stopping Rules",
    "Risk Subgroups",
    "Cluster Trials",
  ]) {
    await userEvent.click(screen.getByRole("button", { name: "Help" }));
    await userEvent.click(screen.getByRole("button", { name: `Open ${name}` }));
    const tab = screen.getByRole("button", { name });
    expect(tab).toHaveClass("tab-active");
    expect(tab).toHaveFocus();
  }
});
