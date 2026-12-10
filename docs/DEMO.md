# Demo walkthrough (issue #21)

One feature from the interface through the backend into the database: paste an AI answer, save
it as a deck, see it in the list. It can be followed on the
[live app](https://flashcards-sigma-two.vercel.app) without anyone from the team present.

## Before you start

You need an account. Sign-up from the app is still in review (#97, #100), so accounts are created
in the hosted Supabase project: Authentication → Users → Add user, with **Auto Confirm User** on.
Locally, `npm run db:reset` creates `demo@flashcards.local` / `demo-password`
([SETUP.md](SETUP.md)).

## Steps

| #   | What you do                                                    | What happens                                                                                                                                                                                             |
| --- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Open `/sign-in`, sign in                                       | `POST /api/auth/sign-in` asks Supabase Auth and the session is kept in a cookie, so every later request is made as you.                                                                                  |
| 2   | On the home page `/`, copy the prompt into any AI with a topic | Nothing is sent anywhere: the AI is not connected to the app.                                                                                                                                            |
| 3   | Paste the AI's answer on `/paste`                              | `parseAnswer` in `lib/import/` reads it in the browser, JSON first and then the `TERM / MEANING` text format, and shows a preview of the cards. Nothing is saved yet.                                    |
| 4   | Press **Save the deck**                                        | `POST /api/decks` with the name, the language and the cards. The route checks the session, the body size (512 KB), the card count (200) and the write rate, then validates every card with zod.          |
| 5   | (inside step 4)                                                | The Supabase adapter (`lib/repositories/supabase.ts`) calls the Postgres function `create_deck_with_cards` as the signed-in user. Deck and cards are written in one transaction: all of them or nothing. |
| 6   | You land on `/decks`                                           | `GET /api/decks` lists your decks with their card counts in one query. Row level security only returns rows whose `owner_id` is you.                                                                     |
| 7   | Open the deck and practise                                     | `POST /api/practice/ratings` sends the round's ratings; `record_ratings` updates the counters on each card you can see.                                                                                  |

## Rows the demo creates

Saving a deck of three cards creates **one row in `public.decks`** and **three rows in
`public.cards`**:

| Table          | Columns written                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `public.decks` | `id` (new uuid), `owner_id` = the signed-in user's `auth.uid()`, `name`, `language` (`et` or `en`), `created_at`, `updated_at` |
| `public.cards` | `id`, `deck_id` = the new deck, `term`, `meaning`, `position` 0, 1, 2, `created_at`; `times_seen`, `times_known` start at 0    |

After one practice round `times_seen`, `times_known` and `last_practiced_at` change on the cards
that were rated. To see the rows: Supabase → Table Editor → `decks` and `cards`, or locally Studio
at http://127.0.0.1:54323.

`owner_id` is set by the database from the session, not taken from the request, and the row level
security policies (`auth.uid() = owner_id`) mean a second account cannot read, change or delete
these rows: it gets `404`, the same as for a deck that does not exist. The checks for this are in
`supabase/tests` (#71).

## Who built which layer

- **Kristo Kukk (Frontend & UX):** the prompt page, the parser and the paste preview, the deck
  list and practice screens.
- **Jako Puusepp (Backend & security):** sign-in and protected routes, the `/api/decks` route with
  its validation and limits, the repository interface.
- **Martin (Database & quality):** the `decks` and `cards` tables with row level security, the
  `create_deck_with_cards` and `record_ratings` functions, the Supabase adapter, the tests and CI,
  and the deployment.

## Not finished

- Sign-up from the app: #97, in review as #100
- The user test and the improvement it asks for: #35, #36
