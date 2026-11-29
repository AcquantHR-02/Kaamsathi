# Kaamsathi Frontend (Phase 6)

Idea/rules: `../backend/Job_Portal_Project_Reference.md` · API history: `../backend/CLAUDE.md` (read only the needed section).
Pattern reference: `C:\Users\Rakesh\Desktop\Audit-Tool\audit-frontend` (same stack, adapt, don't copy blindly).
Templates: `C:\Users\Rakesh\Downloads\Kaamsathi-Frontend-Templates\Kaamsathi-Frontend-Templates\` (see Design).

## Rules
- Step by step, one small piece at a time: before each piece say WHAT + HOW in easy words, list files + folder + why, then build. Ask OK only for idea/decision changes.
- Short replies: must-know points + "🎤 Interview" box. No scope creep.
- After every piece: types + lint, then update this file (**minimum words**).
- Module done → say "✅ MODULE COMPLETE". No git commands/reminders (user commits).
- One visible action per tool call. Never modify `../backend`; report gaps (file + snippet).
- Verify every API against the backend controller + DTO before wiring.
- Senior-level clean code; polished, responsive UI; comments only for non-obvious WHY.
- Ask before running tests; say which specs and why (user is new to Playwright).

## Stack (locked)
Next.js 16.4 (App Router, Turbopack, React Compiler) · React 19.3 · TS strict · AntD v6 + nextjs-registry · RTK Query · styled-components · Motion (`motion/react`) · lucide-react · dayjs · Prettier (120, CRLF). Port **3000**.
- `cacheComponents` OFF (AntD/styled-components random ids break prerender).
- Providers: AntdRegistry → StyledComponentsRegistry → StoreProvider (`makeStore`) → ThemeProvider (ConfigProvider + GlobalStyles + MotionConfig reducedMotion="user" + AntD App).
- Lint `set-state-in-effect`: initial state via `useState(() => …)`; effects only sync outside things.
- ONE `baseApi`; features use `injectEndpoints`. AntD overrides need `&&`. styled-components files need `"use client"`.
- Theme: `<html data-theme>` set before paint (`THEME_INIT_SCRIPT`); `lib/themeMode.ts` (localStorage `kaamsathi.theme`, follows system, cross-tab). Client hooks not exported from `lib/index.ts` (server layout imports it). `<html>`/`<body>` suppressHydrationWarning.
- Security headers in `next.config.ts`; DevTools off in prod; never keep passwords in state.
- Dates: UTC `Instant` → IST via one formatter. Money: whole rupees (`₹1,499`).
- Dev server: never `next build` while `next dev` runs; config change restarts dev; port 3000 busy → ask user to stop old server. Broken `@next/swc-win32-x64-msvc` → delete folder + `npm install`.

## Session (BFF, Audit-style cookies)
Browser never sees tokens; calls same-origin `/api/*`.
- `lib/server/session.ts`: httpOnly cookies `ks_at` (expiresIn − 30 s), `ks_rt` (7 d), sameSite lax; refresh deduped per token (10 s) because backend rotates it.
- Routes: `app/api/auth/login` (cookies → returns `/me` user), `app/api/auth/logout` (always 204), `app/api/[...path]` (forward + Bearer; no access cookie → refresh first; 401 → refresh + retry once; invalid refresh / DELETE me → clear; `auth/refresh` → 404; backend down → 502 `BACKEND_UNAVAILABLE`).
- Client `lib/session.ts` (Audit pattern): `/api/auth/me` once per load; `undefined` checking / `null` signed out; cross-tab signal; sign-in handoff. `useAuth()` → `{ user, isReady, logout }`.
- `proxy.ts` (Step 3) = optimistic guard only, never session logic.

## Folder structure (locked)
```
src/app/            routes only (thin page.tsx → feature component)
  api/              BFF route handlers
  (auth)/           login, register, forgot-password, reset-password, accept-invite, session-expired
  (public)/         Home, jobs, jobs/[id], companies/[id]
  (protected)/      seeker/…, employer/…, admin/… (layout = guard + shell)
src/components/     shared: layout/, ui/
src/config/ lib/ (lib/server/ = server-only) store/ styles/ types/
src/features/<module>/  api/ components/ hooks/ styles/ types/ utils/ index.ts
e2e/                Playwright (gitignored): support/, <feature>.spec.ts
```
One-feature code stays in the feature; import features only via `index.ts`. Lowercase singular folders, created with their first file. Temporary: `app/page.tsx` preview → Home in Step 4.

## Backend contract
- No wrapper: success = DTO; error = `ApiError {timestamp,status,code,message,path}` (show message, branch on code). Page = `{items, page (0-based), size, totalItems, totalPages}`, max 50. `NamedRef {id,name}`; ids are UUID strings.
- `CurrentUser` = `{id,email,fullName,role,status,photoFileId,createdAt}` (`fullName` null on very old accounts). Roles SEEKER / COMPANY_OWNER / RECRUITER / ADMIN.
- One login page for all roles. Register: seeker | company → OTP on the same page (6 digits, 10 min, 5 tries, resend 60 s) → login. Admins never register.
- Login errors: 401 INVALID_CREDENTIALS · 403 EMAIL_NOT_VERIFIED · 403 ACCOUNT_SUSPENDED · 429 ACCOUNT_LOCKED.
- Files: multipart `file` (photo), `screenshot` (payment); photo/logo 2 MB, resume 5 MB pdf/docx, proof 5 MB. Protected images/downloads: fetch → blob URL.
- User's `DEV_EXPOSE_TOKENS` is off → OTP/links only in the IntelliJ console (ask the user).

| Module | Endpoints (`/api`) |
|---|---|
| auth | signup/seeker\|company, verify-email, resend-otp, login, logout, forgot-password, reset-password · GET/DELETE me · PUT/DELETE me/photo · GET users/{id}/photo · invites (owner), invites/accept, GET invites/{token} (preview) |
| company | POST companies · GET companies/{id} (public) · GET/PUT companies/me · PUT companies/me/logo · me/recruiters (+DELETE {id}) · me/transfer-ownership · me/subscription · admin: companies/pending, {id}/verify\|reject |
| masterdata | GET masterdata/{skills,industries,categories,cities}?q · admin …/all, POST, PUT {id}, {id}/activate\|deactivate |
| job | GET jobs (q, cityId, categoryId, skillId, workMode, jobType, experience, salaryMin, page, size), jobs/{id} · owner/recruiter: POST jobs, jobs/mine, PUT {id}, {id}/close\|reopen · seeker: POST/DELETE {id}/save, jobs/saved · admin/jobs (+block\|unblock) |
| seeker | GET/PUT seekers/me · PUT/GET seekers/me/resume |
| application | POST jobs/{id}/apply · applications/mine, applications/{id}, {id}/withdraw · recruiter: jobs/{id}/applications, company/applications/{id} (first open = VIEWED), {id}/resume, {id}/status, {id}/notes, {id}/rating |
| payment | plans · POST payments (multipart), payments/mine · admin/plans, admin/payments/pending, {id}/approve\|reject |
| notification | notifications, unread-count, {id}/read, read-all |
| admin | admin/dashboard, admin/audit-log, admin/users (?excludeSelf; +{id}, suspend/unsuspend/delete), admin/admins |

UI rules: show backend statuses as-is; job card employer badge ("Replies to X% within 4 days" / "New employer"); seeker never sees notes/rating; limit errors → friendly message + link to plans/company.
Gaps → `BACKEND_REQUESTS.md` (add new ones there). #1–#21 ✅ shipped → wire per screen after checking controller + DTO. TODO: `PUT auth/me` rename (settings screen, later).
Company lifecycle: PENDING → VERIFIED/REJECTED; VERIFIED ⇄ SUSPENDED (admin; jobs hidden, not closed); CLOSED final (owner + password or main admin). Errors COMPANY_SUSPENDED/CLOSED/INVALID_STATE.

## Design
- Effects from Skiper UI / Vengeance UI (+ "animeaster", lib unconfirmed): REWRITE in styled-components + Motion in `components/ui/` (no Tailwind), tokens only. Use on Home hero/sections, job/company cards, empty/success states, dashboard numbers; not forms/tables/auth.
- Templates = source of truth: read a screen's template(s) before building; copy sizes/text/states. `Screen--state.html` = states. `13-mobile` = 390 px. `14-ai-phase7` = later.
- Check: `npx playwright screenshot --viewport-size="1440,900" --color-scheme=dark <url> <scratchpad png>` for template + ours, compare.
- Tokens (last "comfort layer") live in `styles/tokens.ts`; no hard-coded colours. Fonts Plus Jakarta Sans 15/24, JetBrains Mono.
- Sizes: inputs/buttons 48px r12; auth card r24 p40 (440/460/480/520 wide); section cards r16; glows blur 100 opacity .18.
- Signed-in UI: sizes via `s(px)` (`styles/scale.ts`); `--s` = clamp(0.9px, 100vw/1440, 1px) on ≥1024px (user's 150%-scaled laptop ≈1280 wide looked too big at 1×).
- Auth pages: sizes via `u(px)`; `--u` = clamp(0.8px, min(100dvh/900, 100vw/1440), 1px) on ≥1024px; short screens → tighter spacing, never smaller text (`shortScreen` in `auth.styles.ts`); brand panel hidden <1024px. Logo top-left corner, theme toggle top-right (logo above the card made Register scroll).
- Feel: no jumps/spinner flashes; skeletons; soft shared motion (`styles/motion.ts`); hover-only scrollbars.
- **Compact layout (user, all modules):** 10-row page fits the screen, no scroll. Full-width table; add/edit/details in right **Drawer** (≤440) from PageHeader button. Toolbar row = `ui/Toolbar` (start filters/`TabStrip` 168px, end search 320px; controls 36px) + `ui/HoverSelect` (options 32px). `FIT_ROW_HEIGHT` = clamp(26px + s(4)×2, (100dvh − s(284))/10, s(60)) (no fixed extra; measured no-scroll 1440×900 / 1280×720 / 1280×600) + 10px (user 2026-11-29; 1440×900 now scrolls ~20–35px), row `.ant-btn-sm` 26px (DataTable + MasterList). 10 rows/page, `FillerRows` (no hover: `tr:not([aria-hidden])`), 10 skeleton rows, one-line rows; fixed layout + `<colgroup>` % + min-width; first col left + ellipsis, rest centered. `StatusBadge` min-width s(124), h s(22). Shell 16/28/16, gaps 12, TopBar 48, title 24/32, subtitle 14/20, header buttons 36. Own row tagged **ME**, no actions.
- Shared UI first (`components/ui/`). Forms: inline validation, backend message in FormErrorAlert (place INSIDE the form), trim emails, Save disabled until valid/changed (non-auth), leave warning.
- In-sentence links get a soft underline (WCAG).
- Off-screen glows: page wrapper `overflow: clip` (both axes), else they add scroll.

## Testing
Playwright + axe (Chromium now; Firefox/WebKit before release). `npm run test:e2e`; terminal: `--reporter=list --output="$env:TEMP\pw-results"`.
`e2e/support/mockApi.ts`: `mockApi`, `apiError`, `mockSignedOut`, `errorBanner`, `waitForAnimations` (call before axe/screenshots). Mocks need no CORS; BFF routes are tested live.
While building → that module's specs; shared code changed → full suite; release → all browsers + live backend.

## Plan (every screen = its template; adjust only when needed and tell the user why)
1 Setup · 2 Auth (2.1 Session · 2.2 API · 2.3 Shell · 2.4 Sign in · 2.5 Register+OTP · 2.6 Forgot/Reset · 2.7 Invite) · 3 App shell + nav + bell · 4 Public · 5 Seeker · 6 Employer · 7 Admin

| Step | Templates |
|---|---|
| 2 | 01-auth/* |
| 3 | 12-common (States, ConfirmDialogs), 09-file (FileUploads); bell = placeholder |
| last (user) | 10-notification (NotificationsPanel, NotificationsPage) — after Step 7 |
| 4 | 05-job (Main = Home, JobSearch, JobDetail), 06 MasterDataPickers, 13-mobile (Home, Search, Job) |
| 5 | 04-seeker, 07 (SeekerDashboard, ApplyFlow--*, ApplicationTracker), 05 SavedJobs, 13 MobileTracker |
| 6 | 03-company (RegisterCompany--*, CompanyProfile, EmployerDashboard, Team, RecruiterView), 05 (EmployerJobs, PostJob, PostBlocked--*), 07 Applicants, 09 ResumeViewer--*, 08 (Billing, SubscriptionStates--*), 02 StaffSettings--owner/recruiter, 13 MobileApplicants |
| 7 | 11-admin, 02 (AdminUsers, AdminUserDetail, StaffSettings--admin/main-admin), 03 (AdminCompanies, AdminCompanyManage), 05 AdminJobs, 06 AdminMasterData--*, 08 (AdminPayments, AdminPlans, AdminBillingHistory) |
| later | 14-ai-phase7 · 10 EmailTemplates (backend emails) |

## Progress
- Branch `feat/admin-modules`. ✅ 1 Setup · 2 Auth · 3.1–3.4 shell · 7.1–7.5. Release TODO: Firefox paste, WebKit hydration race (register spec).
- Shell: sidebar 216 / 72 rail; desktop `TopBar` (user, no template): breadcrumb · ThemeToggle + bell placeholder 34px · account pill; sidebar account block only in mobile drawer.
- Order (user): ADMIN → 4 Public → 5 Seeker → 6 Employer → notifications last. Polish pass done 2026-11-29 (7.1–7.4). Now: new modules again → 7.5 Companies ✅ → 7.6 Payments.
- 7.1 Master data: tabs + counts (`?list=`), inline rename, Hide/Show, add drawer, "Added" column. Polish 2026-11-29 ✅ (spec ✅): Added = `formatShortDate` mono muted; Rename quiet + Hide/Show via `ui/RowAction`.
- `ui/RowAction` = row action button (`width` default 64, `quiet` = template ghost). Used by Plans, Jobs (84), Master data.
- 7.2 Plans: `TabStrip` All/Visible/Hidden + search; compact PlanForm (40px controls, ₹ format, unit suffixes, duration picks, live preview, discard confirm). Polish 2026-11-29 ✅ (spec 10/10, no-scroll 1440/1280): Edit + ghost Hide/Show (muted, 64px same width), empty state → "Create the first plan".
- 7.3 Users (pro pass 2026-11-23, spec 8/8 ✅): role `TabStrip` + counts (`/admin/dashboard`, mocked in spec), "+N new this week", avatar, hover copy-email, status = `StatusBadge variant="dot"`, "/" focuses search (suffix always rendered: AntD remount loses focus), drawer profile card + state notice + actions footer. Cols Name ("No name yet") / Email / Role / Status / Joined / Actions = 16/31/15/15/13/10%, min-width 960; role colours `USER_ROLE_TONE` (admin slate, owner violet, recruiter pink, seeker indigo); icon actions + tooltip; filters → URL; Add admin (main admin, full name); compact UserDetailDrawer (`useUserDetailQuery`, stat tiles, last 5 history). Polish 2026-11-29 ✅ (spec 8/8, no-scroll verified 1440/1280): `lib/format` "Sept"→"Sep"; Joined mono 13 muted; drawer footer = `UserActions labelled` (text buttons 36px, none when locked); company from detail.
- 7.4 Jobs (`features/job`): `GET /admin/jobs`, Location column, "New" tag, Block dialog (+ suspend company), Unblock direct. Polish 2026-11-29 ✅ (`jobs.spec` 8/8, no-scroll 1440/1280): Posted = `formatShortDate` ("20 Nov", year only if not this year) mono 13 muted; template search text. Backend checked: block any status (live → applicants closed politely), unblock → CLOSED.
- 7.5 Companies ✅ (2026-11-29, `companies.spec` 11/11): tabs Pending (default; `/companies/pending`, oldest first, client search/paging) · Verified · Suspended · Rejected · Closed · All (`/admin/companies`, server paging) + dashboard counts; status/q → URL. `CompanyDrawer`: Pending = review (Verify direct, Reject reason) → closes; else manage (plan / live jobs / applications tiles, team, `AdminHistory`), footer Close (main admin only, else disabled) · Transfer (ACTIVE recruiters only) · Suspend / Unsuspend direct. `CompanyReasonDialog` (reject/suspend/close, max 500). Suspend text = backend (jobs hidden, team read-only; no sign-out, no applicant message).
- Audit labels (`admin/utils/auditAction`): backend `action` code first → old rows by route → unknown code humanized; never a raw URL.
- Company drawer team row → `UserDetailModal` (admin, centred, 880 wide, `UserDetails wide` = 2 columns, no scroll; read-only, "Open in Users" → `?q=email`). Owner fact only in review. `DETAIL_DRAWER_STYLES` = bottom fade. History size 3 in company drawer + popup.
- Close ✕ on every drawer/modal = red badge 28px (`GlobalStyles`, user) outline only, light red fill on hover; always top-right (drawers via ConfigProvider `drawer.closable.placement="end"` in `lib/ThemeProvider`).
- Open: light-theme red badge text 3.9:1 (`--bad` #cc4141 on `--badt`) fails axe in `jobs.spec`; proposed darker badge-only red, waiting for user.
- Row click opens the record (user, all tables): `rowOpenProps(open, label)` from `ui/DataTable` on the body `<tr>` (buttons/links/inputs inside keep their own action; Enter/Space; pointer + focus ring). Users → UserDetailDrawer, Companies → CompanyDrawer, Plans → edit drawer, Jobs → new `JobDetailDrawer` (facts, description, tiles, history, Block/Unblock). Master data skipped (row already shows everything).
- Shared drawer parts: `ui/DrawerParts` (Profile, Notice, Section, Facts/Fact, Tiles/Tile, Note, Body) + admin `AdminHistory` (exported) — used by User + Company drawers.
- Auth: lockedUntil notice, OTP triesLeft, reset/invite previews, "Full name" (`FULL_NAME_RULES`) on Register / Accept invite / Add admin. Accept invite: `preview.existingAccount` (recruiter who left a company) → current password only, no name. Re-check Register/Invite height on short screens (`shortScreen` 720px).
- Shared: `lib/format` (IST, ₹), `lib/initials`, `lib/usePagedList`, ui DataTable/Pager/StatusBadge/StatTile/Panel/HoverSelect/TabStrip/Toolbar. Dashboard components drafted, not wired.
- Specs updated, not run: auth (register, forgot-password, accept-invite), plans, users. Users scroll fix unverified (measure script blocked).
