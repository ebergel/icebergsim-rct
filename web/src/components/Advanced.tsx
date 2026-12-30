import { useEffect, useRef, type ReactNode } from "react";

// Less used fields, folded away. It opens by itself when something inside needs attention:
// an error from the engine, or a value that the browser refuses to submit.
export function Advanced({ hasError, children }: { hasError: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    if (hasError && ref.current) ref.current.open = true;
  }, [hasError]);

  return (
    <details
      ref={ref}
      className="advanced"
      onInvalid={() => {
        if (ref.current) ref.current.open = true;
      }}
    >
      <summary>Advanced</summary>
      <div className="advanced-fields">{children}</div>
    </details>
  );
}
