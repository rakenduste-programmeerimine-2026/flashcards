# Design

The whole visual system is in `app/tokens.css`. `/design` renders it as a living reference, so
you can check a change in both themes without clicking through the product.

`/design` ships with the deployed app on purpose ([#98](../../../issues/98)): checking a token
change on a real phone needs a real URL, and gating it behind `NODE_ENV` would take that away.
It carries `robots: { index: false, follow: false }` and says at the top that it is not part of
the product, so nobody arrives there by accident and mistakes it for one. It is also not a
copy of the product — it imports the real card styles, because the last two versions of this
page drifted away from what shipped.

## What the design has to do

A student opens this app with a wall of pasted text and a test tomorrow. The interface should be
quiet, the term on a card should be the loudest thing on the screen, and nothing should compete
with it.

## The idea: a card index

The product is a box of index cards, so the interface is made of paper in a drawer rather than of
UI panels. That one decision settles most of the others: what the colours are, which face the
terms are set in, what a card looks like and what everything that is not a card looks like.

It also replaced the first version of this system, which was an indigo accent on a cool grey page
with every block drawn as the same rounded white card. Nothing was wrong with it. It was also
indistinguishable from any other project, which for a product with a subject this concrete is a
missed opportunity — see [#93](../../../issues/93).

## Colour

| Token             | Is                                                     |
| ----------------- | ------------------------------------------------------ |
| `--color-bg`      | the drawer: a putty grey-green                         |
| `--color-surface` | the card: paper                                        |
| `--color-ink`     | graphite, with a green cast so it belongs to the rest  |
| `--color-rule`    | the blue lines printed across a card face              |
| `--color-mark`    | the marker                                             |
| `--color-accent`  | ink — a primary action is a stamp, not a coloured pill |

**The marker is the only bold colour, and it has one rule: it is a wash behind dark text, never
ink, never a border that identifies something, never a glow.** That is how a highlighter actually
works, and it is also what keeps it accessible — the contrast that matters is always ink on
marker, which is 14:1 in both themes.

It marks: the step you are on, the progress through a deck, a deck you have just saved, the
shuffle switch when it is on, the prompt variant you have chosen, and a primary action under the
cursor. All of those are state. It never decorates.

`--color-good` and `--color-bad` are semantic only: "I knew it" and "I did not know". They are
not variants of anything else, so a rating never looks like a primary action.

Dark mode is the same drawer at night, not an inversion: graphite surfaces that keep a green cast,
rules that go blue-grey, and the marker unchanged — a marker is the same colour in any light.

### The focus ring

The ring colour comes from `--color-focus`, which falls back to `--color-accent`. Anything sitting
on the marker overrides it locally to `--color-on-mark`, because `--color-accent` is near-white in
dark mode and a near-white ring on yellow is 1.01:1 — invisible. `npm run check:contrast` checks
that pair, and caught exactly this while the marker was being introduced.

## Type

Two faces, each with one job.

| Face          | Role                                                                          |
| ------------- | ----------------------------------------------------------------------------- |
| IBM Plex Mono | The voice of a card: terms, headings, deck names, counters, the prompt block. |
| Source Sans 3 | Reading: meanings, body text, buttons, field labels.                          |

A catalogue card is **typed**, so this product's display face is a typewriter rather than a
grotesque. That is the whole reason the mono is promoted from small labels to headings, and it is
why a deck name is set in it too — a deck name is written on the card index, not in prose.

`.label` in `globals.css` is for counters and positions only: a card number, a deck size, a score.
It used to be an ALL-CAPS eyebrow above every heading, which is the single most recognisable tell
of a generated interface and made every screen look like every other screen. Those are gone
([#81](../../../issues/81), [#93](../../../issues/93)). A form label is `.field-label`: sentence
case, read as a word.

Scale steps exist for the things this product actually has. There is no step without a use.

Two border tokens, not one. `--color-line` is a separator and stays quiet. `--color-control` is
the border of a thing you operate — a field, a button, a switch — and meets 3:1 against every
surface it sits on, which WCAG asks of anything you need to see in order to find a control.

## The card

The one object the whole product exists for, and the only place allowed to be loud:

- a ruled face, with a margin rule down the left
- the rule pitch is `--leading-ruled`, and the meaning's `line-height` is the same value, **so the
  words sit on the printed lines**
- the rules are drawn on the writing area, not on the whole face, because the term above can wrap
  to two lines and any fixed offset from the top would put the writing between the lines half the
  time
- cut-card corners: the radii are small, and nothing is pill-shaped except the two segmented
  switches, where the shape is what says "pick one of these"
- one shadow in the app, `--shadow-card`, offset and barely blurred — a sheet on a desk

That alignment is the whole trick. Rules that the text floats between read as stripes.

An earlier version also drew two card edges peeking out behind the top one so the deck looked like
a deck. They were barely legible at the offset that fitted, they pushed outside the layout box on
a narrow screen, and the shadow already says "a sheet of card". Cut.

**Everything that is not a card is flat**: a border, no shadow. Deck rows, the prompt block, the
preview, panels. If everything floats, nothing does.

## Rules for every screen

1. No literal colour, size or radius in a component. If you need a value, add a token.
2. Readable line length for running text: `--measure` (62ch).
3. A 16px minimum side gutter at every width, written with `max()` so it clears a phone's side
   system bar.
4. Works between 360px and 1440px with no horizontal page scroll. Check it — a fixed grid column
   next to `1fr` instead of `minmax(0, 1fr)` is the usual cause.
5. Both themes checked before a pull request, not after.
6. The focus ring from `globals.css` stays visible. Removing it without a replacement is a bug.
7. `prefers-reduced-motion` is respected globally.
8. The marker never becomes ink.

## What we are deliberately not doing

The `ux: craft` label on the UI issues exists because the default look of an AI-assisted project
is recognisable: a cream background with a serif display face and a terracotta accent; a near-black
page with one acid accent; hairline rules and newspaper columns; the same rounded card with the
same soft shadow around every block; and the template chrome that turns up whatever the subject —
an ALL-CAPS eyebrow above every heading, meta strings joined with middle dots, a mono face used
only for small data labels, an arrow glued to every button.

We are not doing those, and two of them had to be taken back out after they arrived on their own.

We are also not adding a utility CSS framework: the tokens are the system, and CSS modules keep
each component's styling next to it.
