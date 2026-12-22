# MathSpace LT implementation plan

## Scope and permissions

Extend the existing website. Preserve its design, portrait, logo, individual lessons and non-Excel individual prices. All visitor/owner UI, errors and emails will be Lithuanian. No online payments.

Plan only: no deployment, DNS changes, provisioning, paid services or real students. Implementation approval does not authorize release or spending. Database enablement requires separate explicit approval and an isolated test backend.

## Verified existing state

- Code: React 19, TanStack Start/Router, Vite, Nitro 3 beta and SSR; not a static-only export. The helper supports external Nitro presets.
- Production `/` and `/registracija` return HTTP 200 with Hostinger headers; registration HTML contains Calendly.
- `/kontaktai` validates inquiries; empty `formEndpoint` means email-draft fallback, not automatic delivery.
- Email discrepancy: code says `info@mathspace.lt`; approved memory says `mathspacelt@gmail.com`. Confirm before changing.
- No connected backend in project facts or inspected code, and no admin. An independently configured Hostinger database cannot be ruled out.
- `Otilija04/mathspace-lt` is owner-reported. No connected GitHub/Hostinger access: commit, watched branch, hPanel settings and external DB status need screenshots without secrets.

## Recommended backend and external hosting

Recommend Lovable Cloud PostgreSQL/authentication with existing TanStack on Hostinger Node.js; no database-server maintenance or frontend rewrite.

```text
Browser → mathspace.lt / Hostinger TanStack server
        → server validation and authorization
        → Lovable Cloud transactional database functions
Owner → Cloud Auth → verified owner role on every admin operation
```

Hostinger runs pages/assets/server calls; Cloud stores schedules, registrations and identity. GitHub syncs code, not data/secrets. Migrations apply immediately: use a separate approved test backend.

Booking uses server-only signing; admin uses verified sessions and DB authorization. Only publishable configuration reaches browsers. Cloud service-role key/database password are unavailable; verify supported external configuration after approved enablement.

Static-only hosting cannot run TanStack server functions: it needs a separate protected API. Keep Node/SSR; reconsider only if hPanel proves Node unavailable and owner approves another runtime.

### Costs and limits

- Hostinger price/Node entitlement/quotas unverified; no upgrade authorized.
- Cloud currently offers a temporary 20-credit monthly allowance on Free/Pro/Business, not indefinite free use. Size/activity/transfer consume credits; exhausted funding can pause service. Enterprise differs.
- Before enablement review smallest instance estimate, storage/connection limits and spending controls; account-specific euro cost/quotas are not verified.
- No paid email/SMS/payments; owner contacts students manually. Automatic email needs separate approval.

Sources: [Cloud](https://docs.lovable.dev/features/cloud), [self-hosting](https://docs.lovable.dev/tips-tricks/deployment-hosting-ownership), [Hostinger Nitro](https://docs.hostinger.com/node.js/overview-1/nitro), [build settings](https://docs.hostinger.com/node.js/build-settings), [Git deployments](https://docs.hostinger.com/node.js/git-deployments).

## Build order

### 1. Approval and hosting gate

Confirm hPanel/repository/auto-deploy settings. Use a development branch not watched by production; no auto-deploying push.

Request separate test Cloud/region/cost approval. Before auth code ask whether owner profiles are needed; propose auth plus owner role only, no student accounts.

### 2. Public content

- Home primary „Registracija“ → `/registracija`; secondary „Peržiūrėti programą“ → `/programa`.
- In `Layout.tsx`, highlight the existing „Registracija“ and remove „Teirautis“. Exactly one registration entry in each desktop/mobile menu; preserve existing order.
- Remove Excel from service data, curriculum, inquiry choices, FAQ prices, footer, home text/board, lesson requirements and metadata. Replace „Šešios kryptys“ appropriately; remove obsolete Excel config/tests.
- Preserve five individual prices: school mathematics/physics 25–32 €/val.; algebra, analysis and statistics each 32–35 €/val.; statistical-analysis consultations 30–35 €/val.
- Add „PUPP 10 kl.“, „VBE 11 kl.“, „VBE 12 kl.“ mathematics group offers: „14 € mokiniui už pamoką“, „Grupėje 3–5 mokiniai“. No invented duration/dates/counts.
- Keep individual prices in `site.ts`; group price in Cloud defaults to 14. Preserve existing registration price quotes.

### 3. Schema and transactional rules

Tables: groups, occurrences, private registrations, owner roles, minimal audit/rate limits. Waitlist/offer states belong on registrations.

Groups hold type/price/lifecycle; occurrences hold UTC start/end, entered/displayed Europe/Vilnius with DST checks. Owner supplies end/duration. Recurrences generate finite dates with exceptions; cohorts allow manual dates.

Proposed unit: cohort membership across published dates, charged per lesson; confirm versus single-date booking first. Cap five per occurrence; minimum three confirmed members.

Exclusive database write functions must:

- Lock affected groups/occurrences consistently; serialize teacher-calendar changes; recheck capacity/conflicts before commit.
- Unique active group/student identity plus idempotency key; normalize inputs but allow siblings sharing guardian email.
- Reject overlapping teacher intervals, allow adjacency; include individual busy blocks. No automatic Calendly sync: owner calendar must be complete.
- Pending/confirmed/unexpired offers count toward five; waiting entries consume no seat.
- „Renkama grupė“ until at least three confirmed. Below three after cancellation reverts active eligibility and flags owner; no silent cancellation of others.
- Cancellation/expiry releases seats atomically; actions idempotent. DB-time expiry checks on reads/writes require no open browser/paid cron.
- Schedule edits require conflict checks/owner acknowledgement, audit and affected-contact list.

### 4. Registration and privacy

`/registracija` offers „Individuali pamoka“ / „Grupinė pamoka“. Preserve individual inquiry; retain Calendly only as a separate individual option if owner confirms. Existing email-draft fallback must clearly disclose that the visitor sends it themselves.

Show published dates/timezone/price/fresh capacity. Refresh on load, visible-page polling and submission; transaction decides seats. Failure says „Nepavyko patikrinti vietų“. No schedule means no sample slots.

Collect first name/class/group/contact email; phone/note optional. Minors use guardian contact. No birth dates/school/sensitive fields. Pending registration does not guarantee a lesson/active group.

Full groups: „Prisijungti prie laukiančiųjų sąrašo“. Public output: schedules/prices/counts/own outcome only; no student/waitlist details.

Privacy notice: controller/contact/purpose/access/retention/deletion. Record version/acknowledgement and guardian declaration; not blanket GDPR consent. No marketing. Owner approves retention/lawful basis before real data.

### 5. Owner-only `/admin`

Lithuanian sign-in/recovery/logout; trusted manual owner account/role, no public signup/admin assignment. Protect page AND server/DB operations.

Owner manages groups/schedules/individual busy times, registrations, confirm/cancel/release and waitlist.

No auto-promotion. Owner selects candidate, makes timed offer holding a seat, contacts family and records accept/decline. Transitions recheck capacity/conflicts atomically. Expired confirmation fails; extension/reoffer deliberate. Owner sets expiry.

### 6. Security and spam

Private tables: deny-by-default RLS, no anonymous raw access. Safe public schedule projection; trusted owner-role records, hardened function privileges/search paths.

DB verifies short-lived server-signed booking envelope to prevent direct API bypass. Custom signing secret stays private in Cloud/Hostinger, never client/source; no service-role key assumption.

Server/DB validate IDs/states/lengths/dates/prices. Persistent rate/payload limits, honeypot/replay protection; no contact payload logs. Reject forged tokens/signatures. No localStorage counts. Challenge provider needs separate approval.

## Tests and acceptance

- Concurrent independent DB clients: six submissions yield five reservations and one full/waitlist result, never six. Race last-seat offers, confirmation/cancellation/expiry and overlapping schedules.
- Below three cannot activate; three confirmed can; cap five; cancellations revert eligibility. Duplicate retries create one record; siblings remain valid.
- Waiting entries hold no seat; deliberate offers hold one; decline/expiry releases it; stale confirmation fails.
- Anonymous/non-owner accounts cannot read private rows, assign roles or invoke admin writes. Test direct API bypass, bad signatures/replays, invalid inputs, spam limits, recovery/logout.
- Vilnius DST boundaries, recurrence exceptions, past dates and group/individual conflicts.
- Desktop/mobile/keyboard forms, capacity refresh, full groups, individual fallback, network failures and owner workflows. Synthetic students only.
- Preserve existing design/pages/portrait/favicon/five prices; one highlighted registration per menu; no public Excel; Lithuanian errors; exclude `/admin` from sitemap/indexing.
- Existing Vitest plus business-rule tests, platform typecheck and external Node production build. Verify server artifact/calls, deep-link refresh, recovery and private cache headers locally; no deployment.

## Owner's manual steps and later release

1. Supply hPanel settings/latest deployment screenshots and repository/branch; no secrets in chat.
2. Confirm email, cohort vs single-date booking, Calendly retention and profile need; provide schedules/end times, offer expiry and retention.
3. Separately approve test Cloud/region/costs; use secret settings, not GitHub; follow guided owner account/role setup.
4. Approve tested behavior; production release needs separate permission.

Later release only: Hostinger Node, build script `build`, output `.output`, entry `server/index.mjs`. Verify/pin external `node-server` without changing preview. Check installed Nitro-beta artifact; configure secrets/auth return URLs and auto-deploy controls. No DNS changes.
