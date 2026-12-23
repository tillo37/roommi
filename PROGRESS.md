# Roommi release checklist

Updated 13 December 2026. The [README](README.md) covers setup. The [case study](docs/case-study.md) explains the main decisions. The [review](docs/portfolio-review.md) and [plan](PLAN.md) describe earlier versions.

## Implemented locally

- [x] Keep the selected campus, dates, stay and filters across the list, map, comparison and details. Show monthly cost, deposit, estimated commute and the cost of the chosen term.
- [x] Isolate demo visitors, support reset, label sample data, and keep document verification and real payments outside the demo.
- [x] Add a connected path with Supabase Auth, private student data, listing photos, favorites, chat and lease requests. Limit data access to relevant accounts.
- [x] Decide competing requests in a Postgres transaction. Protect active leases against overlap and schedule one installment per rental period.
- [x] Apply common search constraints to the assistant and search results. Provide offline matching and cap optional model calls.
- [x] Add an admin area at `/admin` with platform numbers, listing moderation, landlord verification and a read-only list of lease requests.
- [x] Add the concierge pilot. Anyone can ask for a home at `/find` without an account. Admins follow each lead through its steps, keep notes, pick homes and share them through a private link.
- [x] Add lease takeover. A tenant who leaves early offers the rest of the lease, another student asks for it and the landlord decides. Accepting ends the old lease the day before the handover, starts a new one on the same terms and moves the remaining installments.
- [x] Add browser tests for the two roles, seven UI languages, four phone widths, comparison and reset. Run the database and browser suites in CI.
- [x] Record a [mobile walkthrough](docs/media/walkthrough.mp4) and document the project with screenshots and architecture diagrams.

## Verification

The 13 December local run passed the frozen install, typecheck, lint, production build, 102 Vitest cases and 10 Playwright cases in Chrome. A separate check restarted the Next.js process after approval. Both the student and the landlord could reopen the same lease. The listing dialog also returned keyboard focus to its trigger after Escape in both themes.

Run a frozen install, typecheck and lint, then use the [full local suite](README.md#checks) with Docker and Chromium. The connected tests create isolated accounts and sample data in the local Roommi stack. A plain Vitest run skips the database case.

## Before a public release

- [x] Publish the [Vercel demo](https://roommi-one.vercel.app) and link it from the README. Carry sample lease requests and decisions across server instances.
- [ ] For connected hosting, review existing data, back it up, rehearse migrations on staging and repeat the two-account walkthrough across an app restart. Verify email delivery, confirmation and any enabled OAuth redirects.
- [ ] Before taking real leads, have the consent text reviewed under Korean privacy law (PIPA), publish a privacy notice and decide how long to keep contact details. Nothing deletes old leads automatically.
- [ ] Before enabling paid AI, verify the configured model with fictional prompts, review provider data handling, set spend limits and monitor actual usage. Keep the offline path available.
- [ ] Complete [native language review](docs/i18n-review.md) and review housing guidance with a qualified local professional before relying on it.
- [ ] Conduct the [five-student usability study](docs/usability-study.md). Record actual outcomes and follow up on points of confusion.

Real payments, escrow, transit routing and moving-company dispatch are outside this portfolio build.
