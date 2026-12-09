# Auth API

Email and password sign-in with Supabase. The session lives in cookies that the server sets, so
the frontend only calls these endpoints from the same origin and never handles a token.

Students create their own account on `/sign-in?mode=sign-up` and confirm it by email. Why
confirmation is on is under [Email confirmation](#email-confirmation).

## Endpoints

### `POST /api/auth/sign-in`

```json
{ "email": "student@example.com", "password": "...", "next": "/decks/123" }
```

`next` is optional. `200` sets the session cookies:

```json
{
  "user": { "id": "uuid", "email": "student@example.com" },
  "next": "/decks/123"
}
```

Navigate to the returned `next`, not the one you sent. Anything other than a same-site relative
path comes back as `"/"`.

### `POST /api/auth/sign-up`

Same body as sign-in, checked by the same `parseCredentials` (`lib/auth/credentials.ts`):

```json
{ "email": "student@example.com", "password": "...", "next": "/paste" }
```

`200`, for a new address and for one that is already registered alike:

```json
{ "status": "check_email" }
```

The status, the body and the cookies are the same in both cases, so the answer never says
whether an address has an account. No session is set: the student confirms first. Errors that
Supabase raises before it looks the address up (`weak_password`, `invalid_input` for a
malformed address) are passed on as codes; the ones that only some addresses can trigger are
answered with the `200` above (see `lib/auth/sign-up.ts`). The cookies stay the same because
the route only writes the ones set before Supabase replied (`lib/supabase/buffered.ts`).

Rate limited by the same limiter as the write routes (`getWriteRateLimiter`), keyed by the
client address because there is no user yet. `429` carries `Retry-After`.

### `GET /api/auth/callback`

Where the confirmation link lands. It swaps the `code` for a session and redirects to the
`next` the sign-up was sent with, checked with `safeNext` again. If the swap fails (an expired
or reused link, or a different browser than the one that signed up) it redirects to
`/sign-in?next=...` instead: the address is confirmed by then, so signing in works.

### `POST /api/auth/sign-out`

`204` with no body. Calling it without a session is not an error.

### `GET /api/auth/me`

`200`:

```json
{ "user": { "id": "uuid", "email": "student@example.com" } }
```

## Errors

Every error has the same shape. The codes are stable, so translate them by code and do not show
them to the user as they are.

```json
{ "error": "invalid_credentials" }
```

| Status | Code                  | When                                                 |
| ------ | --------------------- | ---------------------------------------------------- |
| 400    | `invalid_input`       | The body is not JSON, or a field is missing or empty |
| 400    | `weak_password`       | Sign-up: Supabase finds the password too short       |
| 401    | `invalid_credentials` | Sign-in failed                                       |
| 401    | `unauthorized`        | The endpoint needs a session and there is none       |
| 429    | `rate_limited`        | Supabase, or the sign-up limiter, is limiting        |
| 503    | `auth_unavailable`    | Supabase cannot be reached or is not configured      |

## Email confirmation

**Decision: confirmation is on** (#97), locally in `supabase/config.toml`
(`[auth.email] enable_confirmations = true`) and in the hosted project.

The reason is account enumeration, not preference. With confirmation on, Supabase answers a
sign-up for an address that already exists with an empty `identities` list and no error, so the
route can answer "check your email" either way. With it off, Supabase answers `User already
registered`, and the route can only pass that on (and confirm the address) or hide it (and tell
a returning student an account was made without signing them in). Trying a sign-in with the
same password does not help: success and failure leak the same bit. The rest of the app already
holds this line: someone else's deck is `404`, not `403`, and sign-in answers
`invalid_credentials` for a wrong password and an unknown address alike.

The cost is one round trip through an inbox, Mailpit locally (http://127.0.0.1:54324).

If a hosted project has confirmation off by mistake, sign-up still answers `check_email` and
does not hand out the session Supabase returns; the server logs the misconfiguration.

### Hosted project

The hosted project has to be set the same way by hand, `config.toml` does not reach it:

- Authentication, Sign In / Providers, Email: **Confirm email** on
- Authentication, URL Configuration: Site URL is the deployed address, and Redirect URLs has
  `https://<deployed host>/**`. Without it the link lands on the Site URL and not on `next`
- A real SMTP sender before the user test (#35). The built-in one sends only a few mails an hour
  and only to the team's own addresses

### Known limits

- **The pasted draft lives in the tab that signed up.** `takeDraft` reads `sessionStorage`,
  which belongs to one tab. The confirmation link usually opens a new tab: that tab is signed in
  and lands on `next`, but without the draft. The draft comes back in the original tab after
  signing in there ("Confirmed? Sign in"). Open question for the frontend: whether the draft
  should move to `localStorage` (or similar) so it reaches the new tab too.
- **Timing.** Supabase sends no mail for an address that is already confirmed, so that answer
  can come back measurably faster. The body and status are the same; nothing pads the time.
- **Rate limit key.** The client address comes from `x-forwarded-for`, which is only
  trustworthy behind the host's proxy (Vercel). Supabase limits sign-ups per IP on its side too.
- **Signing in before confirming** answers `invalid_credentials`, like any failed sign-in.

## Protected pages

`/decks` and everything under it need a session. All other pages are public, including the prompt
page. A signed-out visitor is redirected, with the path they wanted in `next`:

```
GET /decks/123?tab=cards
307 Location: /sign-in?next=%2Fdecks%2F123%3Ftab%3Dcards
```

The `/sign-in` page reads `next` and passes it on to `POST /api/auth/sign-in`.

API routes are never redirected. They answer with JSON.

## Protecting a route handler

Every write endpoint starts with `requireUser()`:

```ts
import { requireUser } from "@/lib/auth/require-user";

export async function POST(request: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.response;

  // auth.user, and auth.supabase for queries as this user
}
```

## Configuration

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Without them the
app still runs: public pages open, `/decks` redirects to `/sign-in` and `/api/auth/*` answers `503`.

For the local stack, `npx supabase status -o env` prints the API URL and the keys. Use the anon key,
or the publishable key if that is what the CLI shows. Never use the service role or secret key here,
because `NEXT_PUBLIC_` values reach the browser.

## Testing without a UI

With the local stack running (`npx supabase start`) and `npm run dev` started. The commands are for
Git Bash, because PowerShell 5.1 strips the quotes from JSON passed to `curl.exe`.

Sign in with the seeded `demo@flashcards.local` / `demo-password`, or sign up and confirm:

```bash
# 200 {"status":"check_email"}, the same for an address that already exists
curl -i -c /tmp/jar.txt -X POST localhost:3000/api/auth/sign-up -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test-password-123","next":"/paste"}'
```

Open the mail in Mailpit (http://127.0.0.1:54324) and follow the link in the same browser, or
with `curl -b /tmp/jar.txt` for the redirect it gives. Users added in Studio
(http://localhost:54323, Authentication, Add user) need "Auto Confirm User" ticked.

Then:

```bash
# signed out
curl -i localhost:3000/api/auth/me                    # 401 unauthorized
curl -i localhost:3000/decks/123                      # 307 /sign-in?next=%2Fdecks%2F123

# wrong password
curl -i -X POST localhost:3000/api/auth/sign-in -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"wrong"}'                                 # 401

# sign in
curl -i -c /tmp/jar.txt -X POST localhost:3000/api/auth/sign-in -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test-password-123","next":"/decks/123"}' # 200

# signed in
curl -i -b /tmp/jar.txt localhost:3000/api/auth/me         # 200
curl -i -b /tmp/jar.txt localhost:3000/decks/123           # 404 until the page exists, no redirect

# sign out
curl -i -b /tmp/jar.txt -c /tmp/jar.txt -X POST localhost:3000/api/auth/sign-out                 # 204
curl -i -b /tmp/jar.txt localhost:3000/api/auth/me         # 401
```
