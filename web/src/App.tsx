import { useEffect, useRef, useState } from "react";
import { api } from "./api";
import type { PageKey } from "./lib/guide";
import { ClusterTrials } from "./pages/ClusterTrials";
import { HelpPage } from "./pages/HelpPage";
import { QuickTrial } from "./pages/QuickTrial";
import { RiskSubgroups } from "./pages/RiskSubgroups";
import { SampleSizePower } from "./pages/SampleSizePower";
import { StoppingRules } from "./pages/StoppingRules";
import { TrialGoesBadly } from "./pages/TrialGoesBadly";

const PAGES: { key: PageKey; label: string; ready: boolean }[] = [
  { key: "quick", label: "Quick Trial", ready: true },
  { key: "imperfections", label: "Trial Goes Badly", ready: true },
  { key: "sample-size", label: "Sample Size & Power", ready: true },
  { key: "stopping", label: "Stopping Rules", ready: true },
  { key: "subgroups", label: "Risk Subgroups", ready: true },
  { key: "cluster", label: "Cluster Trials", ready: true },
];

const HOME_URL = "https://icebergsim.com/";

export function App() {
  const [page, setPage] = useState<PageKey>("quick");
  // True when Trial Goes Badly was opened from an example on Quick Trial, so it runs at once.
  const [runOnOpen, setRunOnOpen] = useState(false);
  // Help covers the current page without closing it, so its numbers and results are kept.
  const [helpOpen, setHelpOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const [specVersion, setSpecVersion] = useState<string>("");

  useEffect(() => {
    api
      .meta()
      .then((meta) => setSpecVersion(meta.spec_version))
      .catch(() => setSpecVersion(""));
  }, []);

  function open(next: PageKey, run = false) {
    setPage(next);
    setRunOnOpen(run);
    setHelpOpen(false);
  }

  // The guides are far down the help page: focusing the tab also scrolls back to the top.
  function openFromHelp(next: PageKey) {
    open(next);
    navRef.current?.querySelector<HTMLElement>(`[data-page="${next}"]`)?.focus();
  }

  return (
    <div className="app">
      <header>
        <h1>
          <a className="home-link" href={HOME_URL}>
            IcebergSim
          </a>{" "}
          <span className="muted">RCT</span>
        </h1>
        <p className="tagline">
          Clinical trial simulator — signal, noise, and sample size, first-hand.
        </p>
        <nav ref={navRef}>
          {PAGES.map(({ key, label, ready }) => (
            <button
              key={key}
              data-page={key}
              className={page === key && !helpOpen ? "tab tab-active" : "tab"}
              disabled={!ready}
              title={ready ? undefined : "coming soon"}
              onClick={() => open(key)}
            >
              {label}
            </button>
          ))}
          <button
            className={helpOpen ? "tab tab-active" : "tab"}
            onClick={() => setHelpOpen(true)}
          >
            Help
          </button>
        </nav>
      </header>
      <main>
        <div hidden={helpOpen}>
          {page === "quick" && (
            <QuickTrial onOpenTrialGoesBadly={() => open("imperfections", true)} />
          )}
          {page === "imperfections" && <TrialGoesBadly runOnOpen={runOnOpen} />}
          {page === "sample-size" && <SampleSizePower />}
          {page === "stopping" && <StoppingRules />}
          {page === "subgroups" && <RiskSubgroups />}
          {page === "cluster" && <ClusterTrials />}
        </div>
        {helpOpen && <HelpPage onOpen={openFromHelp} />}
      </main>
      <footer>
        <p>
          <a href={HOME_URL}>IcebergSim home</a>
        </p>
        <p className="muted">
          Simulated operating characteristics of hypothetical designs — judgment about real
          trials belongs to trialists, statisticians, ethics committees, participants, and
          regulators.
        </p>
        {specVersion && <p className="muted">Version {specVersion}</p>}
      </footer>
    </div>
  );
}
