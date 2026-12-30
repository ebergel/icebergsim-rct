import type { ResultWords } from "../lib/sentences";

export function ResultInWords({ words, lesson }: { words: ResultWords; lesson?: string }) {
  return (
    <section
      className="words"
      aria-labelledby="result-in-words-title"
      data-testid="result-in-words"
    >
      <h2 id="result-in-words-title">What this result means</h2>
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
