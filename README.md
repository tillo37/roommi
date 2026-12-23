# Roommi

**Find a home near campus in Korea, in your language.** Roommi helps international students compare commute estimates, monthly costs and academic lease terms before contacting a landlord. The pilot covers Inha University and Songdo in Incheon, with additional sample homes in Seoul.

[Try Roommi live](https://roommi-one.vercel.app) · [Watch the mobile walkthrough](docs/media/walkthrough.mp4) · [Implementation notes](docs/case-study.md) · [Release checklist](PROGRESS.md)

<p>
  <img src="docs/media/home.jpg" alt="Campus and semester search on a mobile phone" width="30%">
  <img src="docs/media/results.jpg" alt="Search result with monthly total and commute to INU" width="30%">
  <img src="docs/media/listing.jpg" alt="The same home with viewing and lease actions" width="30%">
</p>

## Try the demo

Use Node 22.23.0 and pnpm 11.8.0. No account, database or API key is needed for demo mode.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the public demo](https://roommi-one.vercel.app) or [Roommi locally](http://localhost:3000). Select **Incheon National University**, next March and **One semester**. Compare the first two homes, open the furnished officetel next to INU and request a lease. Under **Profile → Demo account**, choose **김민수**. Open **요청** and accept the request from Aziz. Switch back to **Aziz Karimov** and open **Profile → My leases** to see the schedule.

To try the concierge, open **Find me a home** at `/find` and send a request with made-up details. No account is needed. The request then appears under **Leads** in the admin area, where you can pick homes and open the link a student would receive.

To try a lease takeover, open **Take over a lease** on the home page, choose the officetel near Inha and send a request. Switch to **김민수** and accept it under **요청**. The new lease then appears under **My leases** in Aziz's account. To offer a lease yourself, open one of Aziz's leases and find **Leaving early?**.

To see the admin area, open `/admin` and choose **Open as demo admin**, or switch to the admin under **Profile → Demo account**.

Use fictional data only. Reset the sample account from Profile. A one-hour browser cookie keeps up to eight sample lease requests and their decisions available across server changes. It excludes names and free-text messages. Other sample activity is held in memory per visitor and can disappear if the server changes or restarts. Reset clears the demo cookies and the comparison selection.

## What works

| Capability | Demo | Connected mode |
| --- | --- | --- |
| Accounts | Switch seeded roles | Supabase Auth, email/password and opt-in Google sign-in for students |
| Homes and favorites | Sample listings and stock photography | Postgres, row-level access policies and Supabase Storage uploads |
| Requests | Sample viewings and lease decisions | Persistent requests, atomic acceptance and conflict protection |
| Chat | Polling and curated replies | Realtime updates with polling fallback |
| University verification | Sample badges | Confirmed account email matched to the chosen university's domains |
| Rent and deposits | Simulated payments and move-out workflow | Read-only schedule. No payment processing or escrow |
| Admin | Overview, listing moderation, landlord verification and a read-only request list | Same pages. Access is checked again in Postgres |
| Concierge | Sample leads. Nobody is contacted | Public form without an account, limited to 3 requests a day per contact. Only admins can read leads. The team contacts people itself, since the app sends no messages |
| Lease takeover | Two sample offers. Posting has no photo upload | Tenants can add photos. Other students don't see the street address or who lives there. The handover runs in one Postgres transaction |
| Moving | Estimate and sample request | Saved quote requests. No forwarding to movers |

The seven UI languages are English, Korean, Vietnamese, Chinese, Uzbek, Mongolian and Russian. [Translation review](docs/i18n-review.md) tracks remaining native review. Chat supports Japanese too. The assistant can extract preferences and rank homes offline. Free-text translation and generative explanations require a configured model. Commutes use distance estimates. Newly created homes use approximate neighborhood coordinates.

## Architecture

```mermaid
flowchart LR
    UI[Next.js App Router] --> S[Server actions and routes]
    S --> D[TypeScript domain rules]
    S --> R[Repository]
    R --> M[Per-session demo store]
    R --> P[Supabase Auth and Postgres]
    P --> L[Transactional lease decisions]
    UI --> B[Storage and Realtime]
    S --> A[Optional Claude adapter]
```

## Run with local Supabase

1. Start Docker and run `pnpm dlx supabase@3.6.0 start` from the repo root. Apply new migrations to an existing local stack with `pnpm dlx supabase@3.6.0 migration up --local`. The project uses ports 56320–56324 to coexist with other local stacks.
2. Copy the settings from [.env.example](.env.example) into your local environment. Set `DATA_BACKEND=supabase`, `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:56321` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` to your local publishable or anon key. Use values from the same stack. Rebuild after changing public variables.
3. Start the app. Register a landlord and publish a home with a photo. In a second browser, register a student and complete the student profile. Migrations populate universities. The browser test creates its own listings and accounts.
4. To use the admin area, register an account, then appoint it in the SQL editor and open `/admin`. The app has no way to grant this role.

   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'you@example.org');
   ```

5. To stop the local stack, run `pnpm dlx supabase@3.6.0 stop`. To regenerate types, run `pnpm dlx supabase@3.6.0 gen types typescript --local > src/lib/data/supabase/database.types.ts` and format the generated file.

For hosted use, review all migrations against the target schema and existing lease data first. Set the site URL, configure email confirmation and add the allowed callback URL in Auth. Google requires provider credentials, `SITE_URL`, the site’s `/auth/callback` redirect and `ENABLE_GOOGLE=true`. Enable email confirmation before relying on university badges. The local test configuration automatically confirms test addresses. Public listing media is intended for public room photos only.

Keep `ANTHROPIC_API_KEY` and the optional `SUPABASE_SERVICE_ROLE_KEY` server-side. The latter enables translation cache writes only. Model calls share a 60-call daily allowance per signed-in user in connected mode. Public demo AI is off unless explicitly enabled, with an in-process hourly limit. Set external spend limits and review what content goes to the provider before public use.

## Checks

```sh
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

For the full local suite, use `pnpm test:local` with Docker and Chromium installed. It starts the isolated local stack, applies migrations, runs integration tests, builds the app and exercises both modes on ports 3187 and 3188. It creates disposable accounts and records in that local project. Run it in a development checkout. Rebuild with your deployment environment before publishing.

Originally developed for Supabase Builder Day Seoul. [Original plan](PLAN.md) · [Domain glossary](GLOSSARY.md)
