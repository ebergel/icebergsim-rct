// The help page. The guides and the glossary are data (lib/guide.ts); this file lays them out.
import { GLOSSARY, PAGE_GUIDES, type PageKey } from "../lib/guide";

const SECTIONS = [
  { id: "help-simulated-trial", title: "What a simulated trial is" },
  { id: "help-pages", title: "The six pages" },
  { id: "help-glossary", title: "Glossary" },
  { id: "help-origin", title: "Where IcebergSim comes from" },
] as const;

const [SIMULATED, PAGES, TERMS, ORIGIN] = SECTIONS;

export function HelpPage({ onOpen }: { onOpen: (page: PageKey) => void }) {
  return (
    <div className="help-page">
      <h2>Help</h2>
      <nav className="help-contents" aria-label="On this page">
        <ul>
          {SECTIONS.map(({ id, title }) => (
            <li key={id}>
              <a href={`#${id}`}>{title}</a>
            </li>
          ))}
        </ul>
      </nav>

      <section id={SIMULATED.id}>
        <h3>{SIMULATED.title}</h3>
        <p>
          A randomized trial compares a treatment with a control. Chance decides who receives each
          one, and at the end the trial counts how many patients in each group had the event, such
          as a stroke. Chance also has a say in that count: the same trial, run again with other
          patients, would give a somewhat different result.
        </p>
        <p>
          A real trial is run once, so nobody sees those other results. The computer can show them.
          You decide the truth: how many patients there are, and how much the treatment really
          changes the risk. The app then plays the trial thousands of times, drawing each patient
          by chance, and counts how many of those trials found the truth and how many missed it.
        </p>
        <p>
          The patients are not real, and the results depend on the numbers you enter. A simulation
          tells you how a trial like yours tends to behave. It cannot tell you whether a real
          treatment works.
        </p>
      </section>

      <section id={PAGES.id}>
        <h3>{PAGES.title}</h3>
        <p>
          If this is your first visit, start with the examples on Quick Trial. On every page, the
          “?” next to a field explains it, and the result starts with a short text in plain words.
        </p>
        <div className="guides">
          {PAGE_GUIDES.map((guide) => (
            <article key={guide.key} className="guide" aria-labelledby={`guide-${guide.key}`}>
              <h4 id={`guide-${guide.key}`}>{guide.name}</h4>
              <p className="guide-question">{guide.question}</p>
              <dl>
                <dt>What you do</dt>
                <dd>{guide.steps}</dd>
                <dt>What to look at</dt>
                <dd>{guide.lookAt}</dd>
                <dt>Try this</dt>
                <dd>{guide.tryThis}</dd>
              </dl>
              <button type="button" className="secondary" onClick={() => onOpen(guide.key)}>
                Open {guide.name}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section id={TERMS.id}>
        <h3>{TERMS.title}</h3>
        <dl className="glossary">
          {GLOSSARY.map(({ term, meaning }) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id={ORIGIN.id}>
        <h3>{ORIGIN.title}</h3>
        <p>
          The first IcebergSim was made around 2005 by Eduardo Bergel with David Sackett, the
          physician who helped to found evidence-based medicine. It was shared by PRACTIHC, an
          international group that helped researchers plan practical trials. Its idea was that a
          trial should be planned for what really happens: patients drop out, forget their pills or
          change treatment. This version was written again from the start in 2026 and keeps that
          idea.
        </p>
      </section>
    </div>
  );
}
