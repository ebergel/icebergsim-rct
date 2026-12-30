import type { ReactNode } from "react";
import type { Manifest } from "../types";

type RunManifest = Omit<Manifest, "p_value_method" | "alpha"> & { p_value_method?: string };

// Everything needed to reproduce or cite a run, folded away but always available.
export function TechnicalDetails({
  manifest,
  warnings = [],
  testId = "manifest",
  children,
}: {
  manifest: RunManifest | null; // null when only a formula was used
  warnings?: string[]; // as the engine wrote them; the page explains them in words
  testId?: string;
  children?: ReactNode;
}) {
  return (
    <details className="technical">
      <summary>Technical details</summary>
      {manifest && (
        <>
          <p>
            {manifest.random_seed === null
              ? "No random seed was set, so running this again gives slightly different numbers."
              : "The same inputs with the same seed always give exactly the same result."}
          </p>
          <p className="manifest" data-testid={testId}>
            {manifest.n_simulations.toLocaleString()} simulations · seed{" "}
            {manifest.random_seed ?? "none"} · {manifest.rng_algorithm} ·{" "}
            {manifest.p_value_method && `${manifest.p_value_method} · `}spec {manifest.spec_version} ·
            input {manifest.input_hash.slice(0, 12)}…
          </p>
        </>
      )}
      {warnings.map((warning) => (
        <p className="manifest" key={warning}>
          {warning}
        </p>
      ))}
      {children}
    </details>
  );
}
