import type { SimulationResponse } from "../types";

// Everything needed to reproduce or cite a run, folded away but always available.
export function TechnicalDetails({ result }: { result: SimulationResponse }) {
  const { manifest, warnings } = result;
  return (
    <details className="technical">
      <summary>Technical details</summary>
      <p>
        {manifest.random_seed === null
          ? "No random seed was set, so running this again gives slightly different numbers."
          : "The same inputs with the same seed always give exactly the same result."}
      </p>
      <p className="manifest" data-testid="manifest">
        {manifest.n_simulations.toLocaleString()} simulations · seed{" "}
        {manifest.random_seed ?? "none"} · {manifest.rng_algorithm} ·{" "}
        {manifest.p_value_method} · spec {manifest.spec_version} · input{" "}
        {manifest.input_hash.slice(0, 12)}…
      </p>
      {warnings.map((warning) => (
        <p className="manifest" key={warning}>
          {warning}
        </p>
      ))}
    </details>
  );
}
