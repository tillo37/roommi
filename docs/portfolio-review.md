# Roommi portfolio review

> Historical baseline before the portfolio changes. See [release status](../PROGRESS.md) for current behavior and remaining work.

Reviewed 13 December 2026 against `main` at `2dd5f99`.

**Recommendation** — Keep the visual identity and finish one rental journey. A student arriving from abroad should be able to choose a campus and semester, compare the full costs of two homes, request one, then see the landlord’s decision. This shows product judgment, mobile design, multilingual UX, database design and testing in a single demo.

## What already works well

- The Songdo photo, typography, warm accent color and campus search give the homepage a recognizable identity. Keep the light and dark themes.
- The remote viewing checklist, Korean term explanations and academic dates solve specific problems for international students. Make them central to the demo.
- Strict TypeScript, Zod validation, pure domain functions and explicit lease and deposit transitions give you a good base for regression tests. Keep the separation between AI extraction and deterministic ranking, including the offline fallback.
- The repository interface gives you a place to introduce persistence incrementally. Avoid a framework rewrite.

## First milestone — make the existing demo reliable

Each numbered item is a suggested pull request. Add the regression check with the fix.

### 1. Preserve the student's search

**Reproduced in Chrome.** Search for Incheon National University, March 2027, one semester. The first result (`l-songdo-05`) shows a two-minute walk to INU. Open it and the page shows approximately 35 minutes to Inha and an 18-month program fit. The in-page Back link goes to the homepage. Map navigation also drops the query.

- Use a shared, validated representation of campus, move-in, stay, budget, filters and sort. Preserve it in links to the map, results, comparison and details. Use profile defaults only for unspecified fields. Distinguish “Any university” from “My university.”
- Normalize the hero’s month input for the date field in Filters. Expose the selected stay as a removable chip. Reset currently leaves `stay` in the URL. Validate actual calendar dates.
- Use the selected term for the fit label and request defaults. Show a separate warning if the student would need to renew. In a March 2027 to August 2028 check, three listings passed the fit test while the request validator rejected the full term. One was `l-songdo-06`, with a 12-month maximum.
- Selecting a campus currently sorts by distance. A 119-minute Sinchon result appeared under “Homes near Incheon National University.” Label distant options separately or offer a visible commute limit.

**Done when** the original search survives map → detail → request → Back, including a refresh. The test should use a campus different from the demo profile and verify the six-month term.

Start in `src/lib/explore-params.ts`, `src/lib/student-context.ts`, `src/lib/search/`, `src/components/listings/explore-filters.tsx`, `src/components/listings/listing-card.tsx`, `src/components/layout/bottom-nav.tsx` and `src/app/(tenant)/listings/[id]/page.tsx`.

### 2. Fix mobile actions and show total cost

**Measured in Chrome.** The English “Request to rent” button ended at x = 399.5 CSS pixels on both 375 and 390 pixel screens. The Korean landlord dashboard was 406 pixels wide in a 390 pixel viewport. The video button also covers the photo credit.

- Use one prominent Rent action, a shorter Viewing label and an accessible Chat icon. Allow a two-row layout for longer languages. Give dashboard grid children and card text space to shrink. Separate gallery controls from credits.
- Make the English price block readable without knowing 만. For the INU example, show **₩770,000/month** above “₩650,000 rent + ₩120,000 maintenance” and **₩5,000,000 deposit** separately. Use the same labels in compare and details. Keep Korean shorthand available. Distinguish rent-only filters from monthly total.
- Add commute to the chosen campus and selected lease dates to comparison. These matter more than the current count of amenities. Give Saved a visible entry from results.

**Done when** all primary buttons fit at 320, 375, 390 and 430 pixels in every locale. Assert button bounding boxes as well as document width. The fixed bar clipped even when the page itself reported no overflow. Check keyboard focus, 200% zoom, light and dark themes.

Start in the listing page, `src/components/listings/price.tsx`, `src/components/listings/photo-gallery.tsx`, `src/app/(tenant)/compare/page.tsx` and `src/app/landlord/page.tsx`.

### 3. Enforce availability and correct the rent schedule

| Local reproduction using the mock repository or domain functions | Expected regression check |
| --- | --- |
| Accept `lr-bat`, then create and accept a fresh request for another student for the same home and dates. Both leases covered 25 Feb 2027 through 24 Feb 2028. | Only one overlapping lease can be accepted, even with simultaneous approvals. A non-overlapping request remains eligible. |
| A request starting 21 Dec 2026 was accepted as pending for a listing available 10 Feb 2027. | Reject dates before availability at submission and recheck availability and publication on acceptance. |
| Starting a six-month lease on 29, 30 or 31 March 2027 generated seven full payments. At ₩500,000 per month the demo showed ₩3.5M instead of ₩3M. | Use the contracted rental periods to count installments. Apply due-day clamping separately. Cover month ends, leap years and partial periods. |

Keep acceptance, lease creation, conflicting request updates and schedule creation in one database transaction when moving to Supabase. Enforce non-overlap in the database too. Use a single Seoul calendar date helper for date-only rules. Show the time zone when scheduling a viewing from abroad.

Start in `src/lib/data/mock/mock-repository.ts` (lines 429–505), `src/lib/domain/lease-request.ts`, `src/lib/domain/lease-fit.ts`, `src/lib/domain/rent.ts` and their tests.

### 4. Make the public demo honest and repeatable

- Provide a visible Demo label, two simple role choices and Reset demo. Isolate each visitor’s sample data. Today one process shares a mutable store, the default student and a switcher that lists newly created profiles. Restrict public demos to fictitious inputs and seeded personas. Disable real document submission and avoid collecting personal addresses.
- Hide the admin option until `/admin` exists. Make “List your room” take a student to a clear landlord demo entry. Remove the flower video used as a housing walkthrough in `src/lib/data/mock/seed.ts:265`. Refresh dated fixtures relative to a controlled demo calendar.
- Replace the assistant’s three-month Hongdae example with a supported semester search. Align metadata, trust copy and verification labels with what works. The footer discloses demo data, but the metadata advertises deposit protection and the homepage describes unfinished paperwork tools. Only a domain match is checked for demo university email verification.

**Done when** two fresh browser sessions can complete the same walkthrough independently. Every prominent link has a useful destination. No personal data, paid AI key or real money is required.

## Second milestone — demonstrate full-stack engineering

### 5. Move Supabase ahead of the concierge backlog

The running app only supports `mock`. `src/lib/data/index.ts` throws for other backends, and `src/lib/session.ts` uses a demo cookie. Keep the demo separate from real accounts.

1. Add forward migrations for universities, student profiles, lease requests and missing listing and lease fields. Align the SQL minimum of one month with the app’s four-month minimum. Regenerate types from a clean local database. The current types also omit `moving_requests` from migration 004. The parity test covers only four enums.
2. Connect Supabase Auth and implement user-scoped listing reads and favorites first. Then persist lease requests, decisions and leases. Add a repeatable seed and run the same repository behavior tests against both backends. Keep unsupported features outside the connected flow.
3. Test row-level policies with a student, another student and two landlords. Verify draft visibility across detail, metadata, saved and compare. Fetch only the relevant applicant summaries on landlord pages. Test that users cannot alter protected role or verification fields or confirm the other party’s move-out report.
4. Keep payments simulated. Before any provider integration, validate the transition before charging, make retries idempotent and version the move-out report. In `src/app/actions.ts`, funding calls the provider before validating the transition, and photo changes are detected only by count.

**Done when** an authenticated student submits a request, the correct landlord accepts it in a separate browser, and both see the same lease after an app restart. An unrelated account cannot see or change it.

### 6. Make search and translation dependable

- Share campus, student eligibility, term, furnishings and commute logic between `src/lib/assistant/rank.ts` and `src/lib/search/campus-search.ts`. They currently use different commute formulas. Put explicitly relaxed results in a separate group. Test supported prompts with and without the model.
- Bound AI usage across the assistant, listing localization and chat. Add quotas, timeouts, fallback and cost monitoring before enabling paid calls publicly. Keep original text available. For unavailable translations, replace developer instructions about API keys with a short user-facing message.
- In `src/components/chat/chat-thread.tsx`, show send failures, preserve the draft and support retry. The thread currently reloads every three seconds. Fetch new messages incrementally as histories grow.
- The landing page calls `loadExplore` and then queries listings again for all four rows in `loadHomeRows`. Avoid the unused results pass, batch row data and measure the production page before and after.

## Release checklist

- [ ] Add CI for frozen dependency install, typecheck, lint, Vitest and production build. Pin the tested Node and pnpm versions. Add Playwright journeys for the campus switch, mobile actions and cross-role decision.
- [ ] Run key and placeholder tests over all non-English locales. `src/lib/i18n-keys.test.ts` currently skips Uzbek and Mongolian in both loops. Follow `docs/i18n-review.md` for human review of important terms.
- [ ] Add localized error and missing-listing screens, a clear way to relax an empty search, and a fallback for unavailable photos.
- [ ] Consolidate `README.md`, `PROGRESS.md` and `PLAN.md`. They report different milestones, test counts and database status. Use Roommi in package metadata, remove unused starter assets and add a branded favicon and share preview.
- [ ] Put the demo link, one mobile screenshot, a 60–90 second walkthrough, a small architecture diagram and a working-versus-simulated table at the top of the README. Explain one difficult bug and its regression test.
- [ ] Ask five international students to find a semester home, state the total monthly cost and deposit, then request it. Record completion, time and points of confusion. Report observed results and what changed.

**Portfolio release target** — A reviewer can complete the two-role flow without setup. Show the demo as a prototype after the first milestone. Describe it as Supabase-backed only once the second milestone’s persistence and access checks pass. Defer roommates, takeovers, concierge metrics, moving integrations and real escrow until the core flow has user feedback.

## Review scope

Inventoried 200 tracked files and reviewed application routes, components, domain and data logic, AI, translations, payments, migrations, configuration, tests and project docs. On Node 22.23.0 and pnpm 11.8.0, typecheck, lint, 84 Vitest tests across 14 files and the production build passed. An independent comparison found 839 matching keys and matching placeholder sets in each of seven UI bundles. This does not assess translation quality.

Browser checks used the local production build, including the desktop homepage, mobile search and details, assistant landing screen and Korean landlord dashboard and requests. Date and booking reproductions ran in memory. The hosted deployment, live model responses, a running Supabase database and real transactions were outside these checks.
