# Roommi — original hackathon plan

> This document records the original proposal, including features that were later deferred. For current scope and verification, see the [README](README.md) and [release checklist](PROGRESS.md).

Roommi (formerly "Jip") helps **foreign university students in Korea** find a home for a semester up to the
end of their degree. Students rent directly from landlords, search by commute to their campus, and
get lease terms that follow the academic calendar. The main selling point is trust: deposit protection
and fraud checks. Earlier versions targeted all foreigners; the scope was narrowed on 2026-12-10
(see "Scope" below).

---

## Current state (audit, 2026-12-10, before the student refocus)

Checks: `pnpm typecheck` ✅ · `pnpm lint` ✅ · `pnpm test` ✅ 52 tests / 9 files · `pnpm build` ✅.
Git: `main`, pushed to https://github.com/tillo37/roommi (public; renamed from `jip` on 2026-12-10).

**Done (working on mock data)**
- Explore list + Leaflet map, filters, sort, favourites, compare, listing detail with remote-viewing
  checklist and Korean-term tooltips, viewing requests (in person / video).
- AI assistant: rules-based extraction + Claude layer (structured output, zod-validated, deterministic
  fallback with a visible reason), ranking with "why it fits / watch out".
- Translated 1:1 chat (translate-once cache per message × language, quick-reply templates, polling).
- Landlord dashboard (Korean default): requests, create listing, publish toggle, tenant payment status.
- Demo payments: lease, rent schedule, deposit escrow state machine, move-out checklist.
- Moving help page (service guide with researched prices, estimator, quote requests).
- UI languages en/ko/zh/vi/ru with a language picker; key-parity tests.
- Supabase migrations: schema, RLS for every table, storage buckets, generated types (not applied).

**Stubbed / mocked**
- Data: in-memory `Repository` (resets on restart). Auth: cookie demo-user switcher.
- Payments: `MockPaymentProvider`. Commute: straight-line estimate. Photos: placeholder SVGs.
- Claude paths never run live here (no `ANTHROPIC_API_KEY` in this environment); covered by mocked tests.
- Moving quote requests are saved but not forwarded to movers.

**Broken / risky**
- Nothing failing. Not in scope for students: nightly/short-stay flags (`noArcRequired`,
  `shortLeaseOk` with 1-month goshiwon leases), Gangnam "for professionals" listings. These are removed in step 1.

---

## Scope (new)

- **Users:** foreign degree students (bachelor, master, PhD) plus exchange and language-program students
  enrolled at a university, and the landlords who rent to them. Admins run the concierge pilot.
- **Stay length:** about 4–6 months up to 2–3 years. **No nightly or week-long stays.** Very short stays
  count as lodging under the Tourism Promotion Act, which requires registration, and platforms can be
  fined for listing unregistered lodging. Leases of 4 months or more are ordinary residential leases
  (월세 / 반전세 / 전세).
- **Why this niche:** there are 300k+ international students. Dorms cover only a fraction of them
  (Seoul has about 1 bed per 7–8 students), dorm terms are often capped, and existing apps are either
  Korean-first or built for short stays. The biggest groups are from Vietnam, China, Uzbekistan and Mongolia.
- **Pilot:** Incheon: Inha University, Incheon National University (Songdo), and the Songdo global campus
  universities. Other campus clusters (Sinchon, Anam, Busan) are added as data (`universities` table),
  with no code changes.
- **Principles:**
  1. Search is campus-first: commute time to *my* university.
  2. Lease terms follow the academic calendar.
  3. Trust and safety come first.
  4. Speak the student's language: en, ko, vi, zh, uz, mn.
  5. Renting to a foreign student is easier for a landlord on Roommi than through a 부동산.

### Decisions
- **UI locales:** en, ko, vi, zh, uz, mn, **plus ru**. Russian was added at the user's request before this
  brief and is widely read by Uzbek and Mongolian students, so it stays as a 7th locale. en and ko are
  maintained by hand. The others are machine translations, tracked in `docs/i18n-review.md` (TODO: native review).
- **Roles:** the code keeps the role `tenant`; in the UI and the glossary, a tenant with a student profile is
  a **Student**. Renaming the role would touch the auth, RLS and seed layers for no user-visible gain. A new
  `admin` role runs the concierge.
- **Room types:** 원룸, 투룸, 오피스텔, share-house room and 하숙/homestay. Goshiwon is dropped: it is
  month-to-month and usually treated as lodging-like accommodation.
- **Lease lengths:** a listing's `min_lease_months` must be ≥ 4, enforced in the zod schema and as a DB check.
- **Commute:** the `CommuteEstimator` interface stays; the mock uses straight-line distance with a
  per-cluster transit factor. A real transit API (ODsay / Kakao / Naver) comes later.
- **PDF:** the lease summary is generated server-side with `pdf-lib`, with an embedded Korean font.
- **Business model:** no per-lease commission, because brokering for a fee may need a 공인중개사 licence.
  See `docs/business-and-legal-questions.md`.

### Needs legal review
- [ ] **Leases shorter than 2 years (Housing Lease Protection Act):** a lease shorter than 2 years may be
  treated as 2 years at the tenant's choice. The info text lives in one i18n key, `leaseRequest.legalNote`;
  a lawyer must check it.
- [ ] **Lease takeovers:** Civil Act art. 629 requires the landlord's consent. Check the 4-month minimum for the
  remaining term, how a new contract for the rest of a lease fits the 2-year rule, and how the first deposit is
  settled. The info text is `takeover.legalNote`.
- [ ] **Holding deposits:** the escrow flow is demo-only. Holding real deposits likely needs a licence or a
  licensed partner (전자금융거래법 / PG escrow).
- [ ] **Matching for a fee:** brokering may require a 공인중개사 licence. Pick a business model from
  `docs/business-and-legal-questions.md`.
- [ ] **Paperwork checklists:** the ARC address report, 전입신고 and 확정일자 deadlines are informational
  and labelled "verify with the immigration office".
- [ ] **Student verification documents:** the PIPA basis for collecting them, retention and deletion.
- [ ] **Safety checks:** whether we can lawfully fetch and show 등기부등본 data, and how to word it.

---

## Feature checklist

### Step 1: Scope cleanup, locales, universities, student profile
- [x] Remove short-stay flags and 1–3-month listings; drop goshiwon; add 하숙/homestay
- [x] Locales: add uz + mn (UI); add mn to chat languages
- [x] `universities` (seeded: pilot + expansion clusters, `is_partner`)
- [x] Student profile (university, degree, program dates, visa D-2/D-4, nationality, budget, arrival, still abroad)
- [x] Onboarding: sign up as student or landlord (demo auth creates the profile)
- [x] Student verification stub (upload or university email; mock review; badge shown to landlords)
- [x] Admin role + demo admin account

### Step 2: Campus-first search
- [x] Commute to my campus on every card; "within X minutes" filter (default: my campus)
- [x] New listing fields: min/max lease months, available from, accepts foreign students, accepts semester lease, furnished, deposit negotiable, languages the landlord speaks
- [x] Filters: fits my program dates, move-in, furnished, max deposit, max monthly, commute, room type, verified landlord
- [x] Seed: realistic listings around Inha, INU Songdo and the Songdo global campus (+ a few in Sinchon)
- [x] Tooltips: 하숙, 반전세, 확정일자, 전입신고

### Step 3: Lease requests on the academic calendar
- [x] Request a home with a term: 1 semester / 1 year / until graduation / custom months
- [x] Landlord sees the term and the student's program end date; accept → lease (`term_type`, `program_end_date`)
- [x] Info note on the 2-year rule (single i18n key, needs legal review)

### Step 4: Concierge (manual pilot)
- [x] Public "Find me a home" form (no account) → lead
- [x] Admin leads dashboard: status new → contacted → viewing_sent → matched → lease_signed | lost (+ reason), notes, assign listings, shortlist link
- [x] Metrics: leads per week, match rate, time to match, universities and nationalities

### Step 5: Lease takeover (양도)
- [x] Post "take over my lease" (dates, photos); incoming student claims; landlord approves
- [x] Prominent on the student dashboard

### Step 6: Paperwork
- [ ] Bilingual (ko/en) lease summary PDF
- [ ] Checklist: ARC address report / 전입신고 / 확정일자 (i18n, "informational")
- [ ] Reminders: ARC deadline after move-in, lease end vs program end, visa extension (user-entered)

### Step 7: Trust
- [ ] `SafetyCheckProvider` + mock (registry status, landlord identity, prior-tenant reviews) on each listing
- [ ] Reviews in both directions after completed leases only

### Step 8: Roommates v1
- [ ] Opt-in roommate profile (university, budget, move-in, language, habits)
- [ ] Compatibility list, translated chat request; listings marked "good for 2 sharing"

### Step 9: Assistant + chat
- [ ] Extraction understands campus + program dates + furnished + term; tests
- [ ] Chat translation for vi/zh/uz/mn

### Step 10: Go-to-market stubs
- [ ] University partner page + contact form; partner badge in search
- [ ] `plans` placeholder + pricing page ("coming soon", register interest)
- [ ] `docs/business-and-legal-questions.md`

### Step 11: Supabase
- [ ] Migrations + RLS + storage (verification docs private) + generated types for all of the above (not applied)

---

## Data model changes

| Table | Change |
|---|---|
| `universities` | **new**: id, name_ko, name_en, city, cluster, campus_lat, campus_lng, is_partner, email_domains |
| `profiles` | role + `admin`; `identity_verified` |
| `student_profiles` | **new**: user_id, university_id, degree_level, program_start, program_end, visa_type, nationality, verified_status, budget_deposit, budget_monthly, arrival_date, still_abroad |
| `student_verifications` | **new**: method (document / university email), file path (private bucket), status, reviewed_at |
| `listings` | + max_lease_months, accepts_foreign_students, accepts_semester_lease, furnished, deposit_negotiable, landlord_languages; room_type + `hasuk`, − `goshiwon`; min_lease_months ≥ 4 |
| `lease_requests` | **new**: student, listing, landlord, term_type, start, end, status, message |
| `leases` | + term_type, program_end_date, lease_request_id |
| `lease_takeovers` | **new**: lease, tenant, handover date, end date, months left, note, photos, status (a claim is a `lease_requests` row with `takeover_id`) |
| `roommate_profiles` | **new**: user, university, budget, move-in, languages, habits, active |
| `reviews` | **new**: lease, author, subject, direction, rating, text (completed leases only) |
| `leads` | **new**: contact, university, nationality, dates, budget, status, lost_reason, notes, assigned listings, shortlist token |
| `safety_checks` | **new**: listing, registry_status, owner_match, liens, checked_at, source |
| `reminders` | **new**: user, kind, due_date, lease, done |
| `plans` | **new** (placeholder): id, audience, name, price, status |
| `partner_inquiries`, `plan_interest` | **new**: contact forms for go-to-market tests |

RLS: students see only their own profile and requests; landlords see requests for their listings;
admins see leads; verification files are private (owner + admin only).

---

## Stack (unchanged)

Next.js 15 App Router · TypeScript strict · Tailwind v4 + shadcn (Base UI) · next-intl (cookie locale)
· zod · Leaflet/OSM behind `MapProvider` · Anthropic SDK (`claude-opus-5-5`, structured output, rules
fallback) · `Repository` interface with an in-memory mock · Supabase migrations · Vitest.

## Skills used (Matt Pocock skills plugin)

- **domain-modeling**: `GLOSSARY.md` (now also Student, Program dates, Lease term, Lease request,
  Takeover, Lead); state machines for the lease request, takeover and lead.
- **tdd**: pure logic (term ↔ program matching, commute filter, state machines, extraction) gets
  focused Vitest suites first.
- **codebase-design**: deep modules behind narrow interfaces (`Repository`, `CommuteEstimator`,
  `SafetyCheckProvider`, `Translator`, `PaymentProvider`).

## Progress log
(Updated per step; see the bottom of this file once the build is finished.)
