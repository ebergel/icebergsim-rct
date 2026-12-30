import { useId, useState, type ReactNode } from "react";

interface FieldText {
  label: string;
  help: string; // required on purpose: no field without an explanation
  hint?: string;
  error?: string;
}

interface ControlProps {
  id: string;
  "aria-describedby": string | undefined;
  "aria-invalid": true | undefined;
}

// The "?" next to a label. It opens the explanation in place, so mouse, keyboard and touch all
// work the same way.
function useHelp(label: string, help: string) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return {
    helpId: id,
    button: (
      <button
        type="button"
        className="help-button"
        aria-label={`Help: ${label}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
    ),
    // Always in the page, so that aria-controls and aria-describedby point at something.
    text: (
      <span id={id} className="field-help" hidden={!open}>
        {open ? help : null}
      </span>
    ),
    open,
  };
}

// Label, help, control, and one message line, for any kind of control.
export function Field({
  label,
  help,
  hint,
  error,
  children,
}: FieldText & { children: (props: ControlProps) => ReactNode }) {
  const id = useId();
  const messageId = `${id}-message`;
  const { helpId, button, text, open } = useHelp(label, help);
  const describedBy = [open && helpId, (error || hint) && messageId].filter(Boolean).join(" ");
  return (
    <div className={`field${error ? " field-error" : ""}`}>
      <span className="field-head">
        <label className="field-label" htmlFor={id}>
          {label}
        </label>
        {button}
      </span>
      {text}
      {children({
        id,
        "aria-describedby": describedBy || undefined,
        "aria-invalid": error ? true : undefined,
      })}
      {error ? (
        <span id={messageId} className="field-message" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className="field-hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export function TextField({
  value,
  onChange,
  placeholder,
  ...text
}: FieldText & { value: string; onChange: (value: string) => void; placeholder?: string }) {
  return (
    <Field {...text}>
      {(props) => (
        <input
          {...props}
          type="text"
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

export function SelectField<Value extends string>({
  value,
  options,
  onChange,
  ...text
}: FieldText & {
  value: Value;
  options: [Value, string][];
  onChange: (value: Value) => void;
}) {
  return (
    <Field {...text}>
      {(props) => (
        <select
          {...props}
          value={value}
          onChange={(event) => onChange(event.target.value as Value)}
        >
          {options.map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

export function CheckboxField({
  label,
  help,
  checked,
  onChange,
  testId,
}: {
  label: string;
  help: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  testId?: string;
}) {
  const { helpId, button, text, open } = useHelp(label, help);
  return (
    <div className="checkbox-field">
      <span className="field-head">
        <label className="checkbox">
          <input
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            aria-describedby={open ? helpId : undefined}
            data-testid={testId}
          />
          <span>{label}</span>
        </label>
        {button}
      </span>
      {text}
    </div>
  );
}
