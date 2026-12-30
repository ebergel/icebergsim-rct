import { useId } from "react";
import type { ResultWords } from "../lib/sentences";

export function ResultInWords({
  words,
  lesson,
  title = "What this result means",
  testId = "result-in-words",
}: {
  words: ResultWords;
  lesson?: string;
  title?: string;
  testId?: string;
}) {
  const titleId = useId();
  return (
    <section className="words" aria-labelledby={titleId} data-testid={testId}>
      <h2 id={titleId}>{title}</h2>
      <p>{words.setup}</p>
      <p className="words-headline">{words.headline}</p>
      {lesson && (
        <p className="lesson" data-testid="lesson">
          {lesson}
        </p>
      )}
      {words.details.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
    </section>
  );
}
