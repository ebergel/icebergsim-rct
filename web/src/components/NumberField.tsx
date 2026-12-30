import { Field } from "./Field";

export interface NumberFieldProps {
  label: string;
  help: string;
  value: number | null;
  onChange: (value: number | null) => void;
  step?: number;
  min?: number;
  max?: number;
  error?: string;
  hint?: string;
  allowEmpty?: boolean; // empty input maps to null (e.g. random seed)
}

export function NumberField({
  label,
  help,
  value,
  onChange,
  step,
  min,
  max,
  error,
  hint,
  allowEmpty = false,
}: NumberFieldProps) {
  return (
    <Field label={label} help={help} error={error} hint={hint}>
      {(props) => (
        <input
          {...props}
          type="number"
          value={value ?? ""}
          step={step}
          min={min}
          max={max}
          onChange={(event) => {
            const raw = event.target.value;
            if (raw === "") {
              onChange(allowEmpty ? null : 0);
              return;
            }
            const parsed = Number(raw);
            if (!Number.isNaN(parsed)) onChange(parsed);
          }}
        />
      )}
    </Field>
  );
}
