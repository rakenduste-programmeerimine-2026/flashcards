# Setup

From an empty folder to a running app with a database. Follow it top to bottom.

Deeper detail lives elsewhere: the database itself in [DATABASE.md](DATABASE.md), the deployed
app in [DEPLOY.md](DEPLOY.md), branches and commits in [../CONTRIBUTING.md](../CONTRIBUTING.md).

## Prerequisites

| Tool           | Version             | Check with         |
| -------------- | ------------------- | ------------------ |
| Node.js        | 20.9 or newer       | `node --version`   |
| npm            | comes with Node     | `npm --version`    |
| Git            | any current version | `git --version`    |
| Docker Desktop | any current version | `docker --version` |

Docker has to be **running**, not just installed — the local database runs inside it.
`docker info` answering without an error means it is up.

The Supabase CLI is a dev dependency, so `npm install` gives everyone the same version. Do not
install it globally.

## Clone and install

```bash
git clone https://github.com/rakenduste-programmeerimine-2026/flashcards.git
cd flashcards
npm install
```

## Environment variables

```bash
cp .env.example .env.local        # Windows: copy .env.example .env.local
```

No editing needed. `.env.example` already points at the local Supabase stack, and the keys in
it are the CLI's fixed defaults for every local stack — not secrets.

`.env.local` is gitignored and stays that way. No hosted key belongs in the repository; those
live in the Vercel environment variables ([DEPLOY.md](DEPLOY.md)).

## Start the database

```bash
npm run db:start      # first run downloads the images, a few minutes
```

It prints the API URL, the Studio URL and the local keys. `npm run db:status` prints them again.

The stack applies `supabase/migrations/` and then `supabase/seed.sql`, which creates:

- a demo account — **demo@flashcards.local** / **demo-password**
- one deck of twelve cards, so the deck list and practice have something to show

## Run the app

```bash
npm run dev           # http://localhost:3000
```

Sign in with the demo account. The three steps are prompt → paste → practise.

## Scripts

| Script                   | What it does                                            |
| ------------------------ | ------------------------------------------------------- |
| `npm run dev`            | Development server (Turbopack)                          |
| `npm run build`          | Production build, after the message and contrast checks |
| `npm run start`          | Serve a build made by `npm run build`                   |
| `npm run lint`           | ESLint                                                  |
| `npm run typecheck`      | TypeScript, no emit                                     |
| `npm run format`         | Prettier, writes                                        |
| `npm run format:check`   | Prettier, reports only                                  |
| `npm test`               | Unit tests once                                         |
| `npm run test:watch`     | Unit tests, watching                                    |
| `npm run test:db`        | Database tests — needs `DATABASE_TEST_URL` (see below)  |
| `npm run check:messages` | Estonian and English dictionaries in step               |
| `npm run check:contrast` | WCAG contrast for the token pairs the interface uses    |
| `npm run db:start`       | Start the local stack                                   |
| `npm run db:stop`        | Stop it, keeping the data                               |
| `npm run db:reset`       | Rebuild from the migrations plus the seed               |
| `npm run db:status`      | URLs and local keys                                     |
| `npm run db:diff`        | SQL for changes made by hand in Studio                  |

### Database tests

Skipped unless they are pointed at a database. Uncomment the test variables in `.env.local`
(they are at the bottom of `.env.example`) and run `npm run test:db`. Point them at the local
stack, never at the hosted project.

## Daily workflow

```bash
git switch main && git pull
npm install                 # only when package-lock.json changed
npm run db:reset            # only when supabase/migrations/ changed
git switch -c feat/42-something
# ...work...
npm run lint && npm run typecheck && npm test && npm run build
```

Green locally before the pull request, because CI runs the same commands and a red check blocks
the merge. One issue, one branch, one pull request — [CONTRIBUTING.md](../CONTRIBUTING.md).

## Troubleshooting

**`npm run db:start` hangs or says it cannot reach Docker.** Docker Desktop is not running.
Start it, wait until `docker info` answers, try again.

**A port is already taken.** Usually another Supabase project is still up:
`npx supabase stop --all`. If a different program owns the port, stop that program — do not
change the ports in `supabase/config.toml`, or the URLs in `.env.example` stop matching for
everybody else.

**The app starts but every request fails with `auth_unavailable` or a 503.** `.env.local` is
missing or empty. Copy it from `.env.example` and restart `npm run dev`; the variables are read
at startup.

**Sign-in rejects the demo account.** The seed has not run. `npm run db:reset`.

**A migration will not apply.** Never edit a migration that has already been pushed. Add a new
one, then `npm run db:reset` — see [DATABASE.md](DATABASE.md).

**The build fails on something you have already fixed, or a page renders stale.** Delete the
build cache: `rm -rf .next` (Windows: `rmdir /s /q .next`), then run it again.

**`npm run format:check` reports files you never touched.** Your clone predates
`.gitattributes` (#88), so it still has CRLF line endings on disk. Refresh it once:

```bash
git add --renormalize .
git rm --cached -r . -q
git reset --hard
```

**`npm install` fails on a version error.** Check `node --version` against the table above.
`package.json` requires Node 20.9; Node 18 will not do.

## Local or hosted

| What                               | Database                            |
| ---------------------------------- | ----------------------------------- |
| `npm run dev`, trying out a change | Local                               |
| `npm test`, `npm run test:db`      | Local, never the hosted project     |
| CI on a pull request               | A throwaway Postgres inside the job |
| The deployed app, the user test    | Hosted, set in Vercel               |
