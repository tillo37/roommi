# Progress / handoff (last updated 2026-12-10)

All 7 build-order steps from PLAN.md are done and committed on `main`. See README.md for run instructions,
real vs mocked, and next steps.

## Checks (last run)
- `pnpm typecheck` — clean
- `pnpm lint` — clean
- `pnpm test` — 33 tests / 7 files (extraction, ranking, deposit machine, rent, translation cache, i18n key parity, DB enum parity)
- `pnpm build` — OK; every route returned 200 on `next start`

## Done
- [x] 1. Scaffold, design system, nav, i18n (en/ko), mock repository + 25-listing seed
- [x] 2. Explore / detail / map / favorites / compare / viewing requests
- [x] 3. AI assistant (rules + Claude layer, editable chips, ranked results)
- [x] 4. Translated chat (translate-once cache, quick replies, 3 s polling)
- [x] 5. Landlord dashboard, requests, create listing, publish toggle (Korean default)
- [x] 6. Demo payments: lease view, rent schedule, deposit escrow, move-out; profile page
- [x] 7. Supabase migrations (schema, RLS, storage) + `database.types.ts`; README, `.env.example`

## Not verified
- Claude paths (assistant + translation) never run live — no `ANTHROPIC_API_KEY` in this environment.
- SQL migrations never executed against Postgres (written only, as the brief asked).
- No browser/visual QA pass; checks were type/lint/tests/HTTP 200s.

## Next (top 5 — also in README)
1. SupabaseRepository + Supabase Auth
2. Storage uploads for listing media and move-out evidence
3. Toss Payments behind PaymentProvider (after escrow licensing review)
4. Realtime chat + reminders
5. Transit commute + Kakao map provider
