# i18n review tracker

English and Korean are the reference bundles. Recent revisions still need a language review.
All other bundles are machine-translated and **must be reviewed by a native speaker before launch**.

| Locale | File | Status |
|---|---|---|
| en | `src/messages/en.json` | ✅ source |
| ko | `src/messages/ko.json` | reference · changes pending review |
| zh (Simplified) | `src/messages/zh.json` | Pending native review |
| vi | `src/messages/vi.json` | Pending native review |
| uz (Latin) | `src/messages/uz.json` | Pending native review |
| mn (Cyrillic) | `src/messages/mn.json` | Pending native review |
| ru | `src/messages/ru.json` | Pending native review (kept as 7th locale, see PLAN.md Decisions) |

Also machine-translated: the glossary in `src/lib/domain/terms-i18n.ts` (zh/vi/ru/uz/mn) and the chat
quick-reply templates in `src/lib/translation/templates.ts`, and the seed listing titles in `src/lib/data/mock/listing-i18n.ts` (real listings are machine-translated by Claude when `ANTHROPIC_API_KEY` is set).

Rules:
- Every new key goes into **all** bundles in the same commit (`src/lib/i18n-keys.test.ts` enforces key + placeholder parity).
- Legal/informational strings (`leaseRequest.legalNote`, paperwork checklist) need legal review too — see PLAN.md "Needs legal review".
- When a native speaker signs off on a locale, change its row to ✅ with their initials and the date.
