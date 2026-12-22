# MathSpace LT implementation plan

## Scope and permissions

Extend the existing website. Preserve its design, portrait, logo, individual lessons and non-Excel individual prices. All visitor/owner UI, errors and emails will be Lithuanian. No online payments.

Plan only: no application changes, deployment, DNS changes, provisioning, paid services or real students. Implementation approval is not permission to release or spend. Request separate explicit approval before enabling even a free-tier database; use an isolated test backend.

## Verified existing state

- The checked project uses React 19, TanStack Start/Router, Vite and Nitro 3 beta. `src/server.ts` handles SSR. The Vite helper defaults to Cloudflare but accepts an external Nitro preset. This is not a static-only export.
- `https://mathspace.lt/` and `/registracija` returned HTTP 200 with Hostinger/hPanel headers. The production registration HTML contains the Calendly embed also configured locally.
- `/kontaktai` has a validated inquiry form. `site.formEndpoint` is empty, so submission opens an email draft, not automatic delivery.
- Local email is `info@mathspace.lt`; earlier approved content specifies `mathspacelt@gmail.com`. Resolve this discrepancy before changing contact details.
- Project facts say no backend connected; inspected code has no database client/integration or admin functionality. This confirms no connected database in this Lovable project, not the absence of an independently configured Hostinger database.
- Owner reports GitHub `Otilija04/mathspace-lt`. No GitHub/Hostinger connector is available here. Deployed commit, watched branch, hPanel runtime/settings and external database status cannot be independently confirmed. Obtain screenshots without secrets before hosting changes.

## Recommended backend and external hosting

Use Lovable Cloud managed PostgreSQL and owner authentication with the existing TanStack application on Hostinger Node.js. Avoid maintaining a database server or rebuilding the frontend.

```text
Browser → mathspace.lt / Hostinger TanStack server
        → server validation and authorization
        → Lovable Cloud transactional database functions
Owner → Cloud Auth → verified owner role on every admin operation
```

Hostinger serves assets, SSR pages and application server calls. Cloud stores schedules, registrations and owner identity. External hosting does not move the Cloud database; GitHub carries code, not records or secrets. Migrations change the connected database immediately, so development must not use production data.

Public booking requests use server-only signing configuration; owner operations use verified session credentials and database authorization. Only endpoint/publishable configuration may reach browser code. Lovable Cloud does not provide a service-role key or database password: do not design around exporting either. Verify supported external credentials after approved enablement before dependent implementation.

A static-only Hostinger site cannot execute TanStack server functions. It could use a hosted backend, but would also need a separately hosted protected API. Keep the existing Node/SSR architecture; propose that alternative only if hPanel proves Node unavailable and owner approves another runtime.

### Costs and limits

- Existing Hostinger subscription is separate. Its price, Node entitlement and resource quotas remain unverified; no upgrade is authorized.
- Current Cloud documentation lists a temporary 20-credit monthly Cloud allowance for Free/Pro/Business workspaces, not indefinite free hosting. Instance size, activity and transfer consume credits; exhausted funding can eventually pause the backend. Enterprise arrangements differ.
- Before provisioning, review the smallest suitable instance's displayed monthly estimate, storage/connection limits and available spending controls. No account-specific euro estimate or numeric database capacity is verified here.
- No paid email/SMS/payment service. Owner initially contacts students manually. Automatic email is a separate approved addition.

Sources: [Cloud](https://docs.lovable.dev/features/cloud), [self-hosting](https://docs.lovable.dev/tips-tricks/deployment-hosting-ownership), [Hostinger Nitro](https://docs.hostinger.com/node.js/overview-1/nitro), [build settings](https://docs.hostinger.com/node.js/build-settings), [Git deployments](https://docs.hostinger.com/node.js/git-deployments).

## Build order

### 1. Approval and hosting gate

Confirm deployment screenshots, repository/branch and automatic-deploy behavior. Work on an isolated development branch not watched by production; no push to an auto-deploying branch.

Ask separately to enable a test Cloud backend, select region and approve displayed costs/limits. Before authentication implementation ask whether owner profile data is needed; propose authentication plus owner-role record, without profiles or student accounts.

### 2. Public content

- Home primary „Registracija“ → `/registracija`; secondary „Peržiūrėti programą“ → `/programa`.
- In `Layout.tsx`, highlight the existing „Registracija“ and remove „Teirautis“. Exactly one registration entry in each desktop/mobile menu; preserve existing order.
- Remove Excel from service data, curriculum, inquiry choices, FAQ prices, footer, home text/board, lesson requirements and metadata. Replace „Šešios kryptys“ appropriately; remove obsolete Excel config/tests.
- Preserve five individual prices: school mathematics/physics 25–32 €/val.; algebra, analysis and statistics each 32–35 €/val.; statistical-analysis consultations 30–35 €/val.
- Add „PUPP 10 kl.“, „VBE 11 kl.“, „VBE 12 kl.“ mathematics group offers: „14 € mokiniui už pamoką“, „Grupėje 3–5 mokiniai“. No invented duration/dates/counts.
- Individual prices remain in `src/config/site.ts`. Editable group prices live in Cloud, default 14; retain the quoted price for existing registrations when future prices change.

### 3. Schema and transactional rules

Necessary tables only: groups, dated lesson occurrences, private registrations, owner roles, minimal audit/rate-limit records. Store waitlist and offer states on registrations.

Groups contain offer type, owner-set price and lifecycle. Occurrences have actual start/end timestamps, stored UTC and entered/displayed Europe/Vilnius with DST validation. Require owner-supplied end time/duration before publication. Generate finite dated occurrences from recurrence with exceptions, or enter cohort dates manually.

Proposed booking unit: one registration reserves cohort membership across its published dates, charged per lesson. Confirm versus single-date booking before implementation. Maximum five applies to every occurrence; minimum three refers to the group's confirmed membership.

Exclusive database write functions must:

- Lock groups/occurrences in consistent order and serialize teacher-calendar changes. Recheck all affected capacity and schedule conflicts before committing.
- Enforce unique active group/student identity and submission idempotency keys. Normalize contact/student identity, but allow siblings sharing guardian email: email alone cannot identify a student.
- Reject overlapping active teacher occurrences using start/end intervals; allow adjacent lessons. Include private individual-lesson busy blocks. Calendly is not automatically synchronized; conflict protection depends on complete owner calendar entries.
- Count pending reservations, confirmed registrations and unexpired offered seats toward five; waitlist consumes no seat.
- Keep „Renkama grupė“ until owner confirms at least three students. Allow active/confirmed group only at three or more. Falling below three reverts eligibility/status and flags owner follow-up, without silently cancelling other students.
- Release seats atomically on cancellation/expiry. Repeated actions are idempotent. Use database time and expiry checks on reads/writes, not an open browser or mandatory paid cron.
- Require explicit conflict check/acknowledgement for schedule edits affecting registrations, with audit and affected-contact list for manual notification.

### 4. Registration and privacy

`/registracija` offers „Individuali pamoka“ / „Grupinė pamoka“. Preserve individual inquiry; retain Calendly only as a separate individual option if owner confirms. Existing email-draft fallback must clearly disclose that the visitor sends it themselves.

Groups show only published actual dates/times, timezone, price and fresh capacity. Refresh on load, periodically while visible, and after submissions; the final transaction decides capacity. Failed availability reads say „Nepavyko patikrinti vietų“, not zero or success. No published schedule means a truthful unannounced-schedule message, not sample slots.

Collect student first name, class, selected group and one contact email; phone/note optional. For minors request parent/guardian contact instead of unnecessary student contact details. No birth dates, school names or sensitive fields. Explain pending registration is not an active group or guaranteed lesson.

Full groups show „Prisijungti prie laukiančiųjų sąrašo“. Public output contains only schedules, prices, capacity and own-submission outcome—never student names/emails/waitlist entries.

Privacy notice specifies controller/contact, purpose, access, retention and deletion requests. Record notice version/acknowledgement and explicit guardian declaration where applicable; do not call acknowledgement blanket GDPR consent. No marketing collection. Owner approves retention and lawful-basis wording before real data.

### 5. Owner-only `/admin`

Lithuanian sign-in, recovery and sign-out. Manually provision owner identity and trusted role; no public signup/self-assigned admin. Protect the page, every server action and database function.

Owner creates/edits/publishes/closes groups, enters recurrence/cohort dates, blocks individual times, views private registrations, confirms/cancels students and manages waiting lists.

Released seats are not auto-assigned. Owner deliberately selects a waiting-list entry and makes a time-limited offer holding one seat, contacts the family manually, then records acceptance/decline. Every transition rechecks capacity/conflicts transactionally. Expired offers cannot be confirmed; extending/reoffering is deliberate. Owner chooses expiry, not an invented deadline.

### 6. Security and spam

RLS deny-by-default for private tables; anonymous callers have no raw registration access. Public schedules use a safe projection. Owner privileges come from trusted role records, never editable user metadata. Harden function privileges/search paths.

Booking writes require a short-lived server-signed envelope verified by the database, preventing direct API bypass of server checks. Custom signing material stays in private Cloud configuration and Hostinger server settings, never client/source; this is not a Cloud service-role key.

Validate allowed IDs/transitions, lengths, dates and prices server-side and in DB. Add persistent rate limits, payload limits, honeypot and replay protection; logs exclude contact payloads. Reject forged admin tokens and signatures. No localStorage availability. Add a challenge only if necessary, with separate provider/setup approval.

## Tests and acceptance

- Independent concurrent database clients: six simultaneous distinct submissions yield exactly five reservations and one full/waitlist outcome, never six. Repeat races for last-seat offers, confirmation/cancellation/expiry and overlapping schedule creation.
- Rules: below three cannot activate; three confirmed can; absolute maximum five; cancellation below three flags/reverts status; duplicate retries create one record; siblings remain valid.
- Waitlist: no seat consumed while waiting; deliberate offer holds one; decline/expiry releases it; stale confirmation fails.
- Auth/security: anonymous and non-owner accounts cannot read private rows, assign roles or invoke admin writes. Test direct API/DB bypass, bad signatures/replays, invalid input, rate limits, recovery/logout.
- Dates: Vilnius winter/summer offsets, ambiguous/nonexistent DST times, recurrence exceptions, past dates and group/individual conflicts.
- Browser: desktop/mobile, keyboard labels/errors, fresh counts, full groups, individual fallback, network failure and owner workflows. Only synthetic students in isolated tests.
- Regression: current pages/design/portrait/favicon and five prices; one highlighted registration action per menu; no public Excel mentions; Lithuanian errors; `/admin` excluded from sitemap/indexing.
- Existing Vitest tests plus business-rule tests; platform typecheck; separate external Node production build. Verify `.output/server/index.mjs`, server calls, route refreshes, recovery and private cache headers locally—no deployment.

## Owner's manual steps and later release

1. Supply hPanel deployment settings/latest successful deployment screenshots; confirm repository and watched branch. Never send passwords/keys in chat.
2. Resolve email, booking unit, Calendly retention and profile need. Supply real schedule/end times, offer expiry and privacy retention when configuring groups.
3. Separately approve test Cloud region/costs. Enter configuration through secret settings, not GitHub. Follow guided owner-account/role setup.
4. Approve tested content and behavior. Production release requires another explicit approval.

For a later authorized release, Hostinger documents Node runtime, build script `build`, output `.output`, entry `server/index.mjs`. Verify/pin `node-server` externally while preserving Lovable preview. hPanel may detect it automatically; check artifacts against this installed Nitro beta. Configure server secrets and approved auth return URLs for mathspace.lt, review auto-deploy controls, then deploy only with permission. No DNS change is expected or authorized.
