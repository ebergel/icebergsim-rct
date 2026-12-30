import { cardTexts, describeWarning, type Scenario } from "../lib/sentences";
import type { SimulationResponse } from "../types";
import { MessageList } from "./MessageList";

export function SummaryCards({
  result,
  scenario,
}: {
  result: SimulationResponse;
  scenario: Scenario;
}) {
  return (
    <div>
      <div className="cards cards-explained" data-testid="summary-cards">
        {cardTexts(result, scenario).map(({ key, title, value, detail }) => (
          <div key={key} className={`card${key === "power" ? " card-accent" : ""}`}>
            <span className="card-title">{title}</span>
            <span className="card-value">{value}</span>
            <span className="card-detail">{detail}</span>
          </div>
        ))}
      </div>
      <MessageList
        kind="warning"
        messages={result.warnings.map((warning) =>
          describeWarning(warning, result.manifest.n_simulations),
        )}
      />
      <MessageList kind="note" messages={result.notes} />
    </div>
  );
}
