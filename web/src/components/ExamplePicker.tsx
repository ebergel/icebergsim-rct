export interface ExampleChoice {
  key: string;
  title: string;
  description: string;
}

export function ExamplePicker({
  examples,
  selected,
  disabled,
  onPick,
}: {
  examples: ExampleChoice[];
  selected: string | undefined;
  disabled: boolean;
  onPick: (key: string) => void;
}) {
  return (
    <section className="examples" aria-labelledby="examples-title">
      <h2 id="examples-title">Try an example</h2>
      <p className="muted">One click fills in the numbers below and runs the simulation.</p>
      <div className="example-list">
        {examples.map(({ key, title, description }) => (
          <button
            key={key}
            type="button"
            className="example"
            aria-pressed={key === selected}
            disabled={disabled}
            onClick={() => onPick(key)}
          >
            <span className="example-title">{title}</span>
            <span className="example-description">{description}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
