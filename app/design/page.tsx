import type { Metadata } from "next";
import practice from "@/app/decks/[id]/practice/practice.module.css";
import styles from "./specimen.module.css";

/*
 * Kept on the deployed app rather than gated behind NODE_ENV, because checking a
 * token change on a real phone is the thing this page is most useful for, and that
 * needs a URL. It is not indexed and it says what it is at the top, so nobody
 * arrives here and mistakes it for part of the product. See docs/DESIGN.md.
 */
export const metadata: Metadata = {
  title: "Design tokens",
  description:
    "Living reference for the colour tokens, type scale and components of the flashcards app.",
  robots: { index: false, follow: false },
};

const SWATCHES = [
  ["--color-bg", "page background"],
  ["--color-surface", "cards, header"],
  ["--color-surface-2", "inset areas"],
  ["--color-line", "borders"],
  ["--color-muted", "secondary text"],
  ["--color-ink", "primary text"],
  ["--color-accent", "a primary action, a link"],
  ["--color-mark", "the marker: progress, the current step"],
  ["--color-rule", "the rules printed on a card face"],
  ["--color-good", "knew it"],
  ["--color-bad", "did not know"],
];

const SCALE = [
  ["--text-3xl", "Reformatsioon", "the term on a flashcard"],
  ["--text-2xl", "Practise your cards", "page title"],
  ["--text-xl", "Your decks", "section heading"],
  ["--text-lg", "Reformation, 8 cards", "deck name"],
  ["--text-md", "A 16th-century movement that split the church.", "meaning"],
  ["--text-base", "Body text, the default size for everything else.", "body"],
  ["--text-sm", "Secondary text and helper lines.", "secondary"],
];

export default function DesignPage() {
  return (
    <main className={styles.page}>
      <header className={styles.head}>
        <h1>One system, two themes</h1>
        <p className={styles.notProduct}>
          A reference for whoever is building this, not a page in the product.
        </p>
        <p className={styles.lede}>
          Every colour, size and radius in the app comes from{" "}
          <code>app/tokens.css</code>. This page is the reference: switch your
          system between light and dark and both columns have to stay readable.
          The reasoning is in <code>docs/DESIGN.md</code>.
        </p>
      </header>

      <section className={styles.section}>
        <h2>Colour</h2>
        <ul className={styles.swatches}>
          {SWATCHES.map(([token, use]) => (
            <li key={token} className={styles.swatch}>
              <span
                className={styles.chip}
                style={{ background: `var(${token})` }}
              />
              <code>{token}</code>
              <span className={styles.use}>{use}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Type</h2>
        <ul className={styles.scale}>
          {SCALE.map(([token, sample, use]) => (
            <li key={token} className={styles.scaleRow}>
              <code className={styles.scaleToken}>{token}</code>
              <span
                className={
                  token === "--text-3xl" || token === "--text-2xl"
                    ? styles.display
                    : undefined
                }
                style={{ fontSize: `var(${token})` }}
              >
                {sample}
              </span>
              <span className={styles.use}>{use}</span>
            </li>
          ))}
        </ul>
        <p className={styles.note}>
          Two faces. IBM Plex Mono is the voice of a card — terms, headings and
          counters are typed, the way a catalogue card is. Source Sans 3 is for
          reading a meaning.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Surfaces and actions</h2>
        <div className={styles.demoRow}>
          <div className={styles.panel}>
            <p>
              A deck row, a preview row, a panel. Flat, bordered, no shadow — so
              the card below is the only object on the screen.
            </p>
          </div>
          {/* The real card, from the practice stylesheet rather than a copy of it
              here that drifts away from the product. */}
          <div className={practice.cardStack}>
            <article className={practice.card}>
              <h3 className={practice.term}>Indulgents</h3>
              <div className={practice.meaningArea}>
                <p className={practice.meaning}>
                  A letter sold by the church remitting punishment for sin, and
                  the grievance Luther opened with in 1517.
                </p>
              </div>
            </article>
          </div>
        </div>
        <p className={styles.note}>
          The rule pitch is <code>--leading-ruled</code>, which is also the
          meaning&rsquo;s line-height, so the words sit on the printed lines
          rather than floating between them. The shadow is offset rather than
          blurred, and it is the only one in the app.
        </p>
        <div className={styles.demoRow}>
          <button type="button" className={styles.primary}>
            Primary action
          </button>
          <button type="button" className={styles.ghost}>
            Secondary action
          </button>
          <button type="button" className={styles.good}>
            I knew it
          </button>
          <button type="button" className={styles.bad}>
            I did not know
          </button>
        </div>
        <p className={styles.note}>
          Tab through the buttons: the focus ring is one style for the whole
          app, set once in <code>globals.css</code>.
        </p>
      </section>

      <section className={styles.section}>
        <h2>Progress</h2>
        <div className={styles.meter} aria-hidden="true">
          <i style={{ width: "40%" }} />
        </div>
        <p className={`label tabular ${styles.counts}`}>
          <span>Knew 8</span>
          <span>Missed 4</span>
          <span>Left 12</span>
        </p>
      </section>
    </main>
  );
}
