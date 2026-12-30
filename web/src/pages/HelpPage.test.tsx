// The help page: what a simulated trial is, one guide per page, a glossary and the origin.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { GLOSSARY, PAGE_GUIDES } from "../lib/guide";
import { HelpPage } from "./HelpPage";

describe("HelpPage", () => {
  it("has the four sections, each one reachable from the list at the top", () => {
    render(<HelpPage onOpen={() => {}} />);
    const contents = within(screen.getByRole("navigation", { name: "On this page" }));
    for (const title of [
      "What a simulated trial is",
      "The six pages",
      "Glossary",
      "Where IcebergSim comes from",
    ]) {
      const heading = screen.getByRole("heading", { level: 3, name: title });
      const target = contents.getByRole("link", { name: title }).getAttribute("href");
      expect(target).toBe(`#${heading.closest("section")?.id}`);
    }
  });

  it("explains every page and opens it", async () => {
    const onOpen = vi.fn();
    render(<HelpPage onOpen={onOpen} />);
    expect(PAGE_GUIDES).toHaveLength(6);
    for (const guide of PAGE_GUIDES) {
      const card = within(screen.getByRole("article", { name: guide.name }));
      for (const text of [guide.question, guide.steps, guide.lookAt, guide.tryThis]) {
        expect(card.getByText(text)).toBeInTheDocument();
      }
      await userEvent.click(card.getByRole("button", { name: `Open ${guide.name}` }));
      expect(onOpen).toHaveBeenLastCalledWith(guide.key);
    }
  });

  it("shows every glossary term with its meaning", () => {
    render(<HelpPage onOpen={() => {}} />);
    for (const { term, meaning } of GLOSSARY) {
      expect(screen.getByText(term, { selector: "dt" })).toBeInTheDocument();
      expect(screen.getByText(meaning)).toBeInTheDocument();
    }
  });

  it("tells where the simulator comes from in one paragraph", () => {
    render(<HelpPage onOpen={() => {}} />);
    const origin = screen
      .getByRole("heading", { name: "Where IcebergSim comes from" })
      .closest("section") as HTMLElement;
    expect(origin.querySelectorAll("p")).toHaveLength(1);
    expect(origin).toHaveTextContent("David Sackett");
    expect(origin).toHaveTextContent("PRACTIHC");
  });

  it("shows no internal references", () => {
    const { container } = render(<HelpPage onOpen={() => {}} />);
    expect(container.textContent).not.toMatch(/SPEC|AXIOMS|ARCHITECTURE|§/);
  });
});

describe("GLOSSARY", () => {
  it("is in alphabetical order, without repeated terms", () => {
    const terms = GLOSSARY.map(({ term }) => term.toLowerCase());
    expect(terms).toEqual([...new Set(terms)].sort((a, b) => a.localeCompare(b)));
  });

  // Words that the app shows in results and that a newcomer may not know.
  it.each([
    "alpha",
    "ARR",
    "CER",
    "CI",
    "cluster",
    "design effect",
    "DiD",
    "EER",
    "event",
    "forest plot",
    "ICC",
    "information fraction",
    "MCSE",
    "NNH",
    "NNT",
    "p-value",
    "power",
    "RR",
    "RRR",
    "seed",
    "significant",
    "subgroup",
    "type I error",
  ])("explains %s", (word) => {
    const found = GLOSSARY.some(({ term }) =>
      term
        .toLowerCase()
        .split(/[(),]| and /)
        .map((part) => part.trim())
        .includes(word.toLowerCase()),
    );
    expect(found).toBe(true);
  });
});
