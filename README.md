# Roommi — homes for international students in Korea

Originally built as a direct-rental platform for foreigners in Korea: listings explained in plain language, an AI assistant that turns "I study at Inha, budget 500/50, need ARC-friendly" into ranked homes, chat that translates every message into each reader's language, and demo deposit escrow + rent payments.

> **Status:** hackathon build. Runs entirely on in-memory mock data out of the box. Payments are **demo only** — no money moves, and the platform does not legally hold funds.

Roommi helps **international university students in Korea** find a home near campus for anything from one
semester to graduation. Pilot: Inha University and the Songdo Global Campus (Incheon).

- **Campus-first search:** pick your university, move-in month and stay length (1 semester / 1 year / until
  graduation); every room shows walking or transit time to campus and whether the lease fits your program.
- **Your language:** UI in English, 한국어, Tiếng Việt, 中文, O'zbek, Монгол and Русский; listing titles and chat
  are translated for each reader.
- **Leases on the academic calendar:** request a room for a semester, a year or until graduation; landlords
  accept or decline in Korean.
- **Trust:** verified-landlord badges and Korean rental terms (보증금, 월세, 관리비) explained in plain language.

> **Status — Supabase Builder Day Seoul (hackathon build).** The app currently runs on in-memory demo data. The
> Supabase schema is written and applied separately (see below), but the app is **not yet reading from
> Supabase**. Payments and deposit protection are demo / "coming soon"; the platform does not hold funds.

## Supabase features

| Feature | State |
| --- | --- |
| Postgres schema (`supabase/migrations/…01_schema.sql`): profiles, listings, photos, favorites, viewings, chats, messages + translations, leases, payments, escrow, moving | Written; applied via SQL editor / `supabase db push` |
| Row Level Security on every table (`…02_rls.sql`) | Written |
| Storage buckets + policies for listing photos (`…03_storage.sql`) | Written |
| Auth (anonymous quick sign-in), Realtime chat, data access from the app | **Not wired yet**: the app uses `DATA_BACKEND=mock` |

Next step: implement `src/lib/data/supabase/supabase-repository.ts` behind the existing `Repository`
interface, seed the demo data and switch `DATA_BACKEND=supabase`.

## Features

| Area | What you can do |
| --- | --- |
| **Explore** | Mobile-first list + map (Leaflet/OSM), filters (budget in 만원, area, room type, move-in date, foreigner-friendly flags, no 반지하), sort, favorites, compare 2–3 homes, tooltips for 보증금 / 월세 / 관리비 / 전세 / 반지하 … |
| **Listing** | Swipe gallery, price breakdown, remote **viewing checklist** (sunlight, water pressure, mold, noise, transit, heating, internet, security), request a viewing (in person / video, up to 3 slots) |
| **AI assistant** | Free-text → structured preferences shown as editable chips → ranked results with "why it fits" / "watch out". Explains Korean rental terms (not legal advice). Works without an API key via a rules engine. |
| **Translated chat** | 1:1 per listing. Each message stored once with its original language; readers see their language with a "show original" toggle. Translations cached one row per message × language. Quick replies are pre-translated. |
| **Lease & demo payments** | Rent schedule, Pay now, receipts, reminders; deposit escrow state machine (pending → held → released / refund requested → refunded or disputed) with a timeline; move-out checklist with photos confirmed by both sides. |
| **Landlord** | Korean-first dashboard: stats, accept a viewing slot, tenants' rent/deposit status, create listing (incl. checklist), publish/unpublish. |
| **Profile** | Switch demo account, UI language (en/ko), chat language (en, ko, uz, ru, zh, vi, ja), theme, glossary. |

## Run it

Requirements: Node 20+ and pnpm.

```bash
pnpm install
cp .env.example .env.local   # optional — everything works without keys
pnpm dev                     # http://localhost:3000
```

Other scripts: `pnpm test` (Vitest), `pnpm lint`, `pnpm typecheck` (`tsc --noEmit`), `pnpm build`.

**Demo accounts:** you start as *Aziz Karimov* (tenant, reads chat in English — try switching his chat language to Uzbek). Switch on **Profile → Demo account**; pick *김민수* to see the landlord dashboard (Korean UI). Demo auth is a cookie (`jip_user`) — there is no real sign-in yet.

## Environment variables

| Variable | Needed? | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | optional | Enables Claude for preference extraction, ranking notes, term explanations and chat translation. Server-side only. Without it the assistant uses rules and chat shows a labelled "translation unavailable" passthrough. |
| `ANTHROPIC_MODEL` | optional | Model override (default `claude-opus-5-5`). |
| `DATA_BACKEND` | optional | `mock` (default). |
| `NEXT_PUBLIC_MAP_PROVIDER` | optional | `leaflet` (default). |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | later | For the Supabase backend. |

## Architecture

```
src/
  app/(tenant)/…        Explore, map, listing detail, compare, saved, assistant, chats, leases, profile
  app/landlord/…        Dashboard, requests, create listing, chats, leases (Korean default)
  app/api/assistant     POST — assistant turn (zod-validated)
  app/api/chat/[id]     GET/POST — thread in the reader's language (polled every 3 s)
  app/actions.ts        Server actions (favorites, viewings, listings, payments, deposit, move-out)
  lib/domain/           Pure logic: types, money, geo/commute, deposit state machine, rent schedule, glossary
  lib/assistant/        Preference schema, rule extraction, ranking, service (Claude layer + fallback)
  lib/translation/      Translator interface (Claude / demo), translate-once cache, quick-reply templates
  lib/payments/         PaymentProvider interface + MockPaymentProvider (Toss/Stripe later)
  lib/data/             Repository interface, mock implementation + seed (25 listings), Supabase types
  components/map/       MapProvider interface; Leaflet implementation
supabase/migrations/    Schema, RLS policies, storage buckets (not applied)
```

Key seams — each is an interface with one implementation today:
`Repository` (mock → Supabase), `Translator` (Claude/demo → DeepL/Papago), `PaymentProvider` (mock → Toss/Stripe), `CommuteEstimator` (straight-line → Kakao/Naver transit), `MapProvider` (Leaflet → Kakao/Naver maps).

## Switching to Supabase

1. Create a project (or `pnpm dlx supabase start` locally) and apply the migrations: `pnpm dlx supabase db push`.
   - `…0001_schema.sql` tables, enums, triggers (profile on sign-up, `updated_at`, `last_message_at`)
   - `…0002_rls.sql` RLS on every table. Clients can read but **not** write payments/deposits/deposit events/translations — those go through server code with the service role after validation.
   - `…0003_storage.sql` buckets `listing-media` (public read, owner-folder writes) and `move-out-evidence` (private to lease parties, append-only).
2. Regenerate types: `pnpm dlx supabase gen types typescript --local > src/lib/data/supabase/database.types.ts`.
3. Implement `SupabaseRepository` in `src/lib/data/supabase/` against the `Repository` interface (`src/lib/data/repository.ts`), and return it from `getRepository()` when `DATA_BACKEND=supabase`.
4. Replace the demo cookie session (`src/lib/session.ts`) with Supabase Auth (`@supabase/ssr`).
5. Swap chat polling for a Realtime subscription on `messages` (the migration already adds it to `supabase_realtime`).

## Real vs mocked

| Real | Mocked / stubbed |
| --- | --- |
| UI, i18n (en/ko), dark mode, accessibility work | Data store (in-memory, resets on restart) |
| Assistant rules engine + ranking; Claude layer (with key) | Auth (cookie demo switcher) |
| Translation cache logic; Claude translation (with key) | Payments (`MockPaymentProvider`), escrow |
| Deposit & rent state machines (tested) | Photo upload (placeholder SVGs) |
| SQL schema, RLS and storage policies (written, not applied) | Commute (straight-line estimate, not transit) |

## Legal

Real deposit escrow in Korea requires checking licensing rules (e.g. 전자금융거래법 / registered escrow or PG partners). **TODO(legal)** markers in the code flag where this matters. The assistant explains concepts and is not legal advice.

## Next steps

1. `SupabaseRepository` + Supabase Auth, replacing mock data and the demo session.
2. Real photo/video upload to Storage (signed uploads) for listings and move-out evidence.
3. Payment partner (Toss Payments) behind `PaymentProvider`, after the escrow licensing review.
4. Realtime chat and push/email reminders for rent and viewing confirmations.
5. Transit-based commute times (Kakao/Naver/ODsay) behind `CommuteEstimator`; Kakao map provider.
