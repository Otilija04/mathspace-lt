# MathSpace LT: group registration and private owner administration

## Scope and approval boundaries

Extend the existing website, not rebuild it. Preserve its cream/navy/lavender design, portrait, logo, individual lessons and non-Excel individual prices. All visitor and owner-facing text, errors and emails will be Lithuanian. No online payments.

This is a plan only. No application changes, provisioning, deployment, DNS changes, paid services or real student records are authorized. Plan approval allows implementation work, not production release or spending. Database provisioning needs a separate explicit approval, even if the workspace normally allows Cloud automatically.

## Verified current state

- The checked project uses React 19, TanStack Start/Router, Vite and Nitro 3 beta. `src/server.ts` wraps the SSR server; the Vite helper defaults to Cloudflare but supports an external Nitro preset. This is not currently a static-only frontend export.
- `https://mathspace.lt/` and `/registracija` returned HTTP 200 with Hostinger/hPanel headers. The public registration HTML contains the configured Calendly embed. Locally, `/kontaktai` has a validated inquiry form and `site.formEndpoint` is empty, so it opens an email draft rather than delivering automatically.
- Local configuration currently says `info@mathspace.lt`; earlier approved content says `mathspacelt@gmail.com`. Preserve the current address until the owner resolves this discrepancy; do not silently replace it.
- The project facts report no backend connected, and the checked code has no Cloud client, database integration or admin functionality. This establishes that this Lovable project has no connected database, not that an independently configured Hostinger database is disabled.
- The owner identifies GitHub `Otilija04/mathspace-lt`. No GitHub/Hostinger connector is available here, so the deployed commit, synced branch, hPanel runtime/settings and any external database cannot be independently confirmed. Obtain screenshots of deployment settings and latest successful deployment, without secrets, before changing the hosting target.

## Recommended backend and external-hosting architecture

Use Lovable Cloud for managed PostgreSQL and owner authentication, with the existing TanStack Start application running on Hostinger Node.js. This avoids maintaining a database server on Hostinger and preserves server rendering and current routes.

```text
Visitor / owner browser → mathspace.lt on Hostinger
                       → TanStack server validation and authorization
                       → Lovable Cloud transactional database functions
Owner sign-in          → Cloud Auth → verified owner role on every admin request
```

Hostinger serves assets, pages and application server calls. Cloud stores groups, schedules, reservations and owner identity; moving the website to Hostinger does not move or disable Cloud. GitHub carries code, not database contents or secrets. Cloud migrations affect its database immediately and therefore use a separate approved test backend before any production connection.

The server uses server-only configuration for protected booking requests; admin operations forward a verified owner session and remain subject to database authorization. Only the Cloud endpoint and publishable key can appear in browser code. Do not assume a Cloud service-role key or database password is available: neither is supplied by Lovable Cloud. Verify the supported external configuration after approved enablement, before implementing dependent calls.

A genuinely static Hostinger export cannot execute TanStack server functions. Although a static frontend can use a hosted backend, it would require a separately hosted API for protected submissions, spam checks and admin operations. Do not remove SSR or introduce that second deployment unless hPanel verification proves Node hosting is unavailable and the owner approves the alternative.

### Costs and limits

- Existing Hostinger subscription remains separate; its current price, Node entitlement and resource quotas have not been verified. No upgrade is authorized.
- Lovable Cloud is usage-based, not an indefinitely free database. Current documentation lists a temporary 20-credit monthly Cloud allowance for Free/Pro/Business workspaces. Database size, activity and transfer consume credits; allowance exhaustion can eventually pause the backend. Enterprise arrangements differ.
- Select the smallest appropriate instance and review its displayed monthly estimate, storage/connection limits and workspace spending controls before provisioning. No reliable euro/month estimate or account-specific capacity can be given from the available evidence.
- No paid email provider, SMS, storage uploads or payment integration in the initial release. Owner contacts students manually; any automatic email service is a separately approved addition.

Sources: [Lovable Cloud](https://docs.lovable.dev/features/cloud), [self-hosting](https://docs.lovable.dev/tips-tricks/deployment-hosting-ownership), [Hostinger Nitro](https://docs.hostinger.com/node.js/overview-1/nitro), [Hostinger build settings](https://docs.hostinger.com/node.js/build-settings), [Git deployments](https://docs.hostinger.com/node.js/git-deployments).

## Implementation order

### 1. Hosting and owner setup gate

Confirm the screenshots, repository/branch and automatic-deployment behavior first. Work on an isolated development branch not watched by production; no push to an auto-deploying branch.

Ask separately for approval to enable a test Cloud backend, select its data region and accept its displayed costs/limits. Do not provision while approval is pending. Before authentication implementation ask whether owner profile information is needed; default proposal is authentication plus an owner-role record, without a profile table or student accounts.

### 2. Public content updates

- Home primary button: „Registracija“ → `/registracija`; secondary: „Peržiūrėti programą“ → `/programa`.
- In `Layout.tsx`, make the existing „Registracija“ entry the highlighted action and remove „Teirautis“. Include it once on desktop and once in the opened mobile menu, preserving the existing navigation order.
- Remove Excel from service data, curriculum, inquiry choices, FAQ prices, footer, home text/board, lesson requirements and relevant titles/descriptions. Remove the obsolete „Šešios kryptys“ claim and Excel-specific tests/config. Preserve the five other individual service prices: 25–32, 32–35, 32–35, 32–35 and 30–35 €/val.
- Add three mathematics group offers: „PUPP 10 kl.“, „VBE 11 kl.“, „VBE 12 kl.“. Each displays „14 € mokiniui už pamoką“ and „Grupėje 3–5 mokiniai“. Do not infer duration, dates or availability from offer cards.
- Keep individual prices in `src/config/site.ts`; store editable group prices in Cloud, with an initial default of 14. Price changes affect new registrations; retain the quoted price on existing ones.

### 3. Database and transaction rules

Create only necessary tables: groups, scheduled lesson occurrences, private registrations, owner roles, and a minimal private audit/rate-limit store. Keep reservation/waitlist/offer states in registrations rather than duplicate student tables.

Groups contain offer type, owner-set price, lifecycle and optional recurring schedule. Occurrences contain actual start/end timestamps. Store timestamps in UTC and create/display them in Europe/Vilnius, including daylight-saving validation. Require owner-supplied end time or duration before publishing; invent neither. Generate finite dated occurrences from a recurrence, with exceptions, or enter cohort dates manually.

Proposed default: one registration reserves membership across a cohort's published dates, with the price charged per lesson. Confirm this against single-date booking before implementation. Minimum three refers to the relevant group's confirmed membership; maximum five applies to every occurrence.

Use database functions as the exclusive write path, not client-side counts:

- Lock the relevant group/occurrences and serialize teacher-calendar changes in a consistent order. Validate capacity and all affected occurrences before committing.
- Unique active registration per group and normalized student identity/contact, plus unique submission idempotency key. Permit siblings sharing a guardian email; deduplication must not treat email alone as a student.
- Exclude overlapping active teacher occurrences, using start/end intervals; adjacent lessons may meet at their boundaries. Record individual lesson busy periods privately so group scheduling cannot overlap them. Availability is only as complete as the owner's calendar entries; Calendly is not automatically synchronized.
- Count pending seat reservations, confirmed registrations and unexpired offered seats toward the maximum of five. Waiting-list entries do not consume seats.
- Group starts „Renkama grupė“. Owner may mark it active/confirmed only when at least three students are confirmed. If cancellations bring it below three, revert its eligibility/status and flag owner follow-up; never silently cancel the remaining students.
- Cancellation and offer expiry release capacity transactionally. Repeated requests/cancellations are idempotent. Expiry is checked using database time on every relevant read/write, not dependent on a browser being open.
- Schedule edits with existing registrations require an explicit conflict check and owner confirmation; retain an audit record and identify affected students for manual notification.

### 4. Public registration and privacy

Keep `/registracija` and offer „Individuali pamoka“ / „Grupinė pamoka“. Preserve the individual inquiry flow; keep Calendly only as a clearly separate individual option if the owner wants it retained. Existing mailto fallback must continue to disclose that the visitor sends the draft themselves.

For groups, show only owner-published schedules, Lithuanian dates, Europe/Vilnius timezone and fresh remaining-seat totals. Read on page load, refresh periodically while visible and after a submission; the final database transaction always decides capacity. On a connectivity failure show „Nepavyko patikrinti vietų“, not a zero count or success. When no schedule exists, say it is not announced; do not display sample availability.

Collect student first name, class, selected group and one contact email; optional phone and short note. For minors request a parent/guardian contact instead of unnecessary student contact details. Do not collect birth dates, school names or sensitive information. Explain that pending registration is not an active group or guaranteed lesson.

Show a privacy notice explaining purpose, controller/contact, access, retention and deletion request process. Record notice version and acknowledgement; any guardian declaration must be explicit. Do not describe a privacy acknowledgement as blanket GDPR consent. No marketing checkbox or consent is needed for this scope. Owner must approve retention and lawful-basis wording before real data is accepted.

Full groups offer „Prisijungti prie laukiančiųjų sąrašo“. Public responses contain only schedules, price, capacity and the visitor's submission outcome—never student names, emails or waitlist membership.

### 5. Private `/admin` and deliberate waitlist flow

Provide Lithuanian owner sign-in, recovery and sign-out. Manually provision the owner identity and assign its role through a trusted administrative step. No public signup or editable admin role. Protect `/admin`, every server action and database function; hiding a page is not authorization.

Owner can create/edit/publish/close groups, enter recurring or dated schedules, block individual times, view private registrations, confirm/cancel students, release seats and manage waiting lists.

A released seat is not automatically assigned. Owner deliberately selects a waiting-list entry and creates a time-limited offer, temporarily holding one seat. Owner contacts the guardian/student manually and explicitly records acceptance or decline. Confirmation, cancellation and expiry recheck capacity and conflicts in one transaction. Expired offers cannot be confirmed; extending or reoffering is deliberate. Owner chooses the offer expiry rather than an invented deadline.

### 6. Security and abuse protection

Enable RLS deny-by-default on all private tables; anonymous callers have no raw registration-table access. Public schedule reads return a dedicated safe projection. Owner writes require the trusted role, not user-editable metadata. Harden database-function privileges and search paths.

Public booking writes require a server-signed, short-lived request envelope checked in the database, preventing callers from bypassing server checks via a publishable key. Store signing material privately in Cloud and server environment settings, never in source or client bundles. Keep the signing key custom—not a presumed Cloud service-role key.

Validate allowed group/status transitions, string lengths, date ranges and owner prices server-side and in the database. Add persistent rate limits, payload limits, honeypot and replay protection; submission logs exclude contact payloads. Reject forged admin sessions, invalid signatures and repeated abusive submissions. Booking availability never comes from localStorage. Add a challenge only if abuse requires it and its provider/setup receives separate approval.

## Test strategy and acceptance

- Database integration tests with independent concurrent clients: six simultaneous distinct submissions to an empty group produce exactly five seat reservations and one waitlist/full outcome; never six. Repeat races for confirmation, cancellation, expired offers and overlapping schedule creation.
- Rules: below three cannot activate; three confirmed can activate; five is the absolute cap; cancellation below three flags/reverts group state; duplicate retries return one registration; siblings remain valid.
- Waitlist: no capacity consumed while waiting; deliberate offer holds one seat; only one candidate receives that last seat; decline/expiry releases it; stale confirmation fails safely.
- Security: anonymous and ordinary authenticated users cannot read private rows, grant roles or use admin actions. Test direct database/API calls, tampered inputs, signing replay, rate limits and recovery/logout behavior.
- Dates: Vilnius winter/summer offsets, nonexistent/ambiguous DST times, recurrence exceptions, past dates, overlapping group and individual lessons.
- Browser: desktop and mobile, keyboard labels/errors, real capacity refresh, full-group waitlist, individual fallback disclosure, network failure and owner workflows. Only synthetic test students in the isolated test backend.
- Regression: all existing routes, portrait/favicon/design, five retained prices, exactly one header registration action per menu, no public Excel mentions, Lithuanian UI including error pages; `/admin` excluded from sitemap/indexing.
- Build: existing Vitest tests plus new business-rule tests, platform typecheck, and a separate external Node-target production build. Verify produced `.output/server/index.mjs`, server calls, direct-route refreshes, auth recovery and private cache headers locally—without deployment.

## Owner's manual steps and later release gate

1. Supply hPanel settings/latest deployment screenshots and confirm production repository/branch; never share passwords or keys in chat.
2. Resolve contact email, booking unit, Calendly retention and owner-profile need. Supply actual schedules/end times, retention policy and offer expiry when configuring groups.
3. Separately approve test Cloud enablement/region and displayed costs; enter required credentials through secret settings, not GitHub source. Create the owner account and trusted role with guided steps.
4. Approve tested content and behavior. Production release remains a separate future decision.

For that later release, Hostinger's documented Nitro settings are Node.js runtime, build script `build`, output `.output`, entry `server/index.mjs`; pin/verify `node-server` externally while preserving Lovable preview behavior. hPanel may detect the preset automatically, but verify the generated artifact against this installed Nitro beta. Configure server secrets and approved auth return URLs for mathspace.lt, review auto-deploy controls, then deploy only on explicit authorization. No DNS change is expected or authorized.
