import { withoutReferences } from "../lib/format";

// Warnings or notes that came with a result. Nothing is shown when there are none.
export function MessageList({
  kind,
  messages,
  testId,
}: {
  kind: "warning" | "note";
  messages: string[];
  testId?: string;
}) {
  if (messages.length === 0) return null;
  return (
    <ul className={`banner banner-${kind}`} data-testid={testId}>
      {messages.map((message) => (
        <li key={message}>{withoutReferences(message)}</li>
      ))}
    </ul>
  );
}
