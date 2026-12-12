# Roommi · Designing for a semester abroad

An incoming student choosing a room has three questions. Can I reach class on time? Can I afford the recurring cost and the upfront deposit? Will the landlord take me for just one semester?

Roommi puts those decisions in the same search. A sample Songdo home costs ₩650,000 rent plus ₩120,000 maintenance per month. The six-month recurring total is ₩4,620,000. The ₩5,000,000 deposit is separate. A remote viewing checklist and translated quick replies help the student ask follow-up questions before arriving.

[Watch the 65-second demo](media/walkthrough.mp4) · [Landlord view](media/landlord.jpg) · [Student confirmation](media/lease.jpg)

## Three engineering decisions

**Keep the search in the URL.** The first version showed a two-minute walk to INU, then switched to a 35-minute commute to the profile’s default university on the details page. Map, comparison and listing links now carry the selected fields. A browser test opens a different campus, switches views, refreshes, and checks the six-month request.

**Separate rental periods from due dates.** A six-month term starting on 31 March can touch seven calendar months. The previous loop generated seven charges when it clamped the billing day to the 28th. The schedule now checks the rental anniversary. The database creates one row per contracted month.

**Let the database decide conflicts.** A landlord can have multiple requests for one home. Approval locks the listing, checks the request and creates the lease, installments and deposit record together. Overlapping requests close while later stays remain eligible. A database exclusion constraint backs up the transaction. The integration suite races two approvals and expects exactly one success.

```mermaid
erDiagram
    PROFILES ||--o| STUDENT_PROFILES : studies
    UNIVERSITIES ||--o{ STUDENT_PROFILES : enrolls
    PROFILES ||--o{ LISTINGS : owns
    LISTINGS ||--o{ LEASE_REQUESTS : receives
    PROFILES ||--o{ LEASE_REQUESTS : submits
    LEASE_REQUESTS ||--o| LEASES : creates
    LEASES ||--o{ PAYMENTS : schedules
    LEASES ||--|| DEPOSITS : records
    LISTINGS ||--o{ CONVERSATIONS : concerns
    CONVERSATIONS ||--o{ MESSAGES : contains
    MESSAGES ||--o{ MESSAGE_TRANSLATIONS : translates
```

## Homepage measurements

The landing page now fetches one list of eligible homes for four curated rows. The original version also ran an unused search and read the list separately for each row. The Next.js production report showed 209 kB of first-load JavaScript at the hackathon commit, 237 kB during development and 210 kB after simplifying date validation.

Local response times were similar. In the final run, median time to receive the homepage HTML was 80.7 ms at commit 2dd5f99 and 79.0 ms in the revised build. An earlier run favored the original version. Each run used 30 alternating requests per version after five warm-ups, with a persistent session per server and mock data. This measures local rendering. Hosted database latency and browser rendering still need measurement.

## Next validation

Ask five incoming students to choose a semester home and explain the monthly cost, deposit and commute before requesting it. Record completion, time, misunderstandings and where each student needed help. These are proposed study measures. No user outcomes have been collected.

[Study script and observation sheet](usability-study.md)
