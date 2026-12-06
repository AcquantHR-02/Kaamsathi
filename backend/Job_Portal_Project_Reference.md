# Job Portal – Project Reference

Instructions and context for building this project. Read the whole file before starting any work.

## 1. Overview

Job portal for India, built by one developer. One Spring Boot application (modular monolith), Next.js and MySQL 8.

| Layer | Choice |
| --- | --- |
| Frontend | Next.js (App Router): `/seeker`, `/employer`, `/admin`, plus role-based middleware |
| Backend | ONE Spring Boot application (latest stable), Java 21, Maven. Modular monolith: one module (feature folder) per business area |
| Database | MySQL 8, ONE database `kaamsathi_db`, Flyway migrations |
| Auth | `auth` module inside the app: Spring Security + JWT (no Keycloak) |
| Events | Spring application events inside the app (no message broker) |
| Rate limit | In-app (Bucket4j, in memory): login, apply, search, signup, forgot-password, resend-otp. Redis only if several app instances |
| Files | MinIO, S3-compatible (added later) |

**Why a monolith:** one app to run, debug and deploy. Each module keeps clean borders, so it could be split into services later if ever needed.

| Role | Can do |
| --- | --- |
| `SEEKER` | Profile, resume, search, apply, track status |
| `COMPANY_OWNER` | Register company, invite recruiters, buy plan, post jobs |
| `RECRUITER` | Post jobs, manage applicants for the company |
| `ADMIN` | Verify companies, approve payments, moderate, view stats |

A company can have several recruiters. Jobs belong to the company, not to an individual recruiter.

## 2. Business rules

| Rule | Value |
| --- | --- |
| Free tier | 5 job posts per company, lifetime; 1 recruiter |
| Paid plans | Subscription; limits are active job slots + recruiter seats |
| Job expiry | 60 days, then auto-close; the slot is freed |
| Expiry reminder | A few days before expiry; recruiter can renew |
| Payment | Fake, no real money: transaction ID + optional screenshot |
| Activation | Only after the admin approves the payment |
| Pending requests | At most 1 per company |
| Renewal | Same flow; the new period starts when the current one ends |
| Lapsed plan | Live jobs run to expiry; no new posts; short grace period |
| Company verification | Admin must verify the company before its first post |
| Application tracker | Seeker sees every step with its date: Applied → Viewed → Shortlisted → Interview → Decision |
| No-response closure | No recruiter action for 14 days → application `CLOSED_NO_RESPONSE` + polite message to the seeker. Recruiter is reminded on day 10. Job closed / expired → its pending applications are closed the same way |
| Employer response score | Public: "Replies to X% of applicants within 4 days", over the last 90 days. Reply = recruiter moves or rejects the application (viewing alone is not a reply); auto-closed = no reply; withdrawn and < 4-day-old applications are not counted; < 10 applications → "New employer" (no score). Shown with its basis ("based on N applications, last 90 days") |
| Search ranking | Employer score is a gentle boost after keyword relevance; new employers count as neutral |

Plan names, prices and limits are not fixed yet. The admin sets them in the Plan module.

## 3. Modules

| Module | v1 features | Later |
| --- | --- | --- |
| auth | Users, BCrypt passwords, signup (seeker / company), login, JWT access + refresh tokens, logout, login lockout, email verification, password reset, recruiter invites, suspend / delete | Google sign-in, admin 2FA |
| company | Company + verification, team / seats, public response score (stored on the company) | — |
| seeker | Seeker profile | Profile visibility |
| job | Jobs, expiry scheduler, entitlement / quota check, MySQL FULLTEXT search (+ employer-score boost), saved jobs | Elasticsearch, job alerts, recommendations |
| masterdata | Skills, cities, industries, job categories | — |
| application | Apply (profile + resume snapshot), duplicate check, pipeline stages, viewed tracking, status history / seeker timeline, withdraw, recruiter notes, 14-day auto-closure + day-10 recruiter reminder, daily employer response stats | Bulk actions, interview scheduling, screening questions |
| payment | Plans, payment requests, admin approval queue, subscriptions, expiry / renewal scheduler, billing history | Coupons, PDF receipts |
| file | Resume / logo / screenshot upload, type + size checks, signed URLs, access control | Virus scan |
| notification | Event listeners, email templates, in-app notifications | User preferences, SMS / WhatsApp |
| admin | Dashboard stats, moderation, audit log | Scam / fake job reports |
| common | Error format, security setup, shared config (no business logic) | — |

Admin actions live in the module that owns the data. For example, company verification is in `company` and payment approval is in `payment`.

**Cross-cutting:** global error handler, Flyway, Actuator health, structured logs, CORS, rate limiting, DPDP consent and account deletion. Later: Prometheus, Grafana, OpenTelemetry, data export, retention cleanup.

### Module details

**Security (whole app)**
- One `SecurityConfig`: public endpoints (signup, login, refresh, logout) are open; everything else needs a valid JWT.
- The JWT is checked once, by Spring Security, inside the app. Role rules use `@PreAuthorize`.
- CORS for the Next.js frontend. Rate limits on login (10/min per IP), apply (30/hour per user), search (60/min per IP), signup (10/hour per IP, seeker + company together), forgot-password and resend-otp (5 per 15 min per IP each): token bucket in memory (Bucket4j), 429 `RATE_LIMITED` + `Retry-After`; rules in `application.yml`.

**company**
- Company registration: name, logo, GSTIN, website, industry, size, location. Logo: `PUT/DELETE /api/companies/me/logo` (owner, image ≤ 2 MB), `GET /api/companies/{id}/logo` (public).
- Public company page: `GET /api/companies/{id}` (no login, VERIFIED only): profile, logo, response score, live job count. Public list `GET /api/companies?q=&industryId=` (most live jobs first); `GET /api/jobs?companyId=` = its jobs.
- Verification: `PENDING → VERIFIED / REJECTED` (with reason), reviewed by the admin. Only verified companies can post jobs.
- A company is never deleted. `SUSPENDED` (any admin, undoable, with reason): jobs hidden (not closed), team read-only (writes → 409 COMPANY_SUSPENDED), plan kept. `CLOSED` (owner with password, or main admin with reason; final): live jobs closed (waiting applications closed politely), recruiters removed, plan cancelled, waiting payment rejected; the owner may then delete their account (company row stays, owner_id NULL). Admin can also transfer ownership to an ACTIVE recruiter of the company.
- Team: owner invites recruiters (invite token issued by the `auth` module), removes them, transfers ownership. Recruiter seat limit comes from the company's plan (free = 1).

**seeker**
- Personal details, education, experience, skills, preferred locations, expected salary.
- Resume attached through the `file` module; can be replaced.

**job**
- Create, edit, close, reopen. Fields: title, description, skills, experience range, salary range, location, work mode (remote / hybrid / onsite), job type, category.
- Every job has `company_id` and `created_by` (recruiter).
- Scheduler closes jobs after 60 days and sends reminders a few days before.
- Entitlement / quota: before every job post and recruiter invite, ask the `payment` module's public service for the company's limits (free posts used, active job slots, recruiter seats, subscription end date).

**job: search and saved jobs**
- Filter by keyword, location, skills, experience, salary and work mode using MySQL FULLTEXT search.
- Home page: `GET /api/jobs/stats` (live jobs, verified companies, posted this week, % answered) and `GET /api/jobs/facets` (live-job counts per category / city / work mode / job type, same filters as search); public, cached 5 min.
- Seekers can save jobs.

**masterdata**
- Skills, cities, industries and job categories are managed by the admin.

**application**
- Apply stores a snapshot of the seeker's profile and the resume version at that moment, so later edits don't change what the recruiter sees.
- One application per seeker per job.
- Recruiters move candidates through the stages; every change is recorded in a status history (who, what, when).
- Seekers can withdraw. Recruiter notes and ratings are visible only inside the company.
- Tracker: the first time a recruiter opens an application it becomes `VIEWED` (`viewed_at`). The seeker sees a timeline built from the status history.
- `first_response_at` = first time the recruiter moves the application past `VIEWED` (including reject). Used for the employer score.
- Daily scheduler: day 10 without action → reminder to the recruiter; day 14 → `CLOSED_NO_RESPONSE` + polite message to the seeker.
- Daily stats job computes each company's response score and saves it through `CompanyService` (dependency stays application → job → company, no cycle). Job search reads it from the company.

**payment**
- Plan: name, price, duration in days, active job slots, recruiter seats. Admin creates and edits plans.
- Payment request: plan, transaction ID, optional screenshot, status, rejection reason. Only one pending request per company.
- Subscription: plan, start and end dates, status. Renewal approved early starts when the current period ends.
- Built behind a `PaymentProvider` interface with one implementation, `ManualApprovalProvider`, so a real gateway can be added later without changing subscription logic.
- Billing history for companies and admin.

**file**
- Upload and download for resumes (PDF / DOCX), logos and payment screenshots (images), with type and size checks.
- Access control: a resume is downloadable only by its seeker, recruiters of companies they applied to, and admins. Today files are on local disk and streamed by JWT-protected endpoints; short-lived signed URLs come with MinIO (later).

**notification**
- Listens to the events in section 6 and sends emails from templates.
- In-app notifications with read / unread state.

**admin**
- Dashboard: users, companies, active jobs, applications, approved payments. Trends: `GET /api/admin/dashboard/trends?days=7|30|90` = per IST day signups by role, applications, jobs posted, payments approved + revenue (zero-filled).
- Moderation: block jobs, suspend users or companies.
- Audit log of every admin action (who, what, when): `action` (e.g. COMPANY_VERIFIED), `targetType`, `targetLabel` (name snapshot) — V24; `details` ("PENDING → VERIFIED · Reason: …", from a fixed safe field list, never request bodies) — V29. Admin lists filter by IST date range (`from`/`to`) and more (plan, company, city, category, work mode, job type).

**Privacy (India DPDP Act)**
- Consent checkbox at signup, account deletion, and limited retention of old applications.

## 4. Auth module design

**Tables**
- `users`: id, email (unique), password_hash, role, status (`UNVERIFIED` / `ACTIVE` / `SUSPENDED`), company_id (nullable), failed_login_count, locked_until, timestamps
- `refresh_tokens`: hashed token, user_id, expiry, revoked
- `verification_tokens`: hashed token, user_id, type (`EMAIL_VERIFY` / `PASSWORD_RESET`), expiry, used, attempts (email OTP: 6 digits, 10 min, max 5 wrong tries, resend after 60 s)
- `recruiter_invites`: email, company_id, invited_by, hashed token, expiry, status

**Endpoints** (all under `/api`)
- `POST /api/auth/signup/seeker`, `POST /api/auth/signup/company` (`fullName`, email, password, consent). Every account has a display name (`users.full_name`): asked at signup, invite accept and admin create; `PUT /api/auth/me {fullName}` changes it; a seeker's profile save keeps it in sync.
- `POST /api/auth/login`, `POST /api/auth/refresh`, `POST /api/auth/logout`
- `POST /api/auth/verify-email` `{email, otp}`, `POST /api/auth/resend-otp`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `POST /api/auth/invites` (owner), `GET /api/auth/invites/{token}` (public preview: email, company, inviter email, `existingAccount`), `POST /api/auth/invites/accept` (recruiter: new account → `fullName` + new password; `existingAccount` → current password only)
- `GET /api/auth/reset-password/{token}` (public preview: masked email)
- `GET /api/auth/me`, `DELETE /api/auth/me` (delete own account, password asked again)
- Admin "Users" screen: `GET /api/admin/users?q=&role=&status=&page=` (any admin), `POST /api/admin/users/{id}/suspend` / `unsuspend` (any admin for non-admins; only the MAIN admin for other admins), `DELETE /api/admin/users/{id}` (MAIN admin only; owner with a company → 409). Nobody can suspend / delete the main admin or themselves. List rows carry `company`, `ownsCompany`, `mainAdmin`; `excludeSelf=true` hides the caller. `GET /api/admin/users/{id}` = detail (security + role-based activity; admin module).
- `POST /api/admin/admins` {email} (MAIN admin only = ADMIN_EMAIL from .env; new admin gets a 24 h set-password link → `reset-password` → ACTIVE), `GET /api/admin/admins` (any admin; `mainAdmin` flag). Admins never register; all roles use the one login page.

**Tokens**
- Access token: JWT signed with RS256, valid 15 minutes. Claims: user id, role, company id.
- Refresh token: valid 7 days, rotated on every refresh, stored hashed.
- The app signs with the private key and checks with the public key (key files outside the project).

**Security rules**
- BCrypt for passwords; never log or return them.
- Store refresh, verification and reset tokens hashed, with an expiry, and make each single-use.
- Lock the account temporarily after 5 failed logins.
- Forgot-password returns the same response whether or not the email exists.
- Email verification = 6-digit OTP (no link): after Register, the SAME register page shows an OTP box; correct OTP → account ACTIVE → user goes to the one Login page. Password reset still uses a link. Until the notification module exists, log the OTP and reset links to the console.

## 5. Key flows and statuses

**Payment approval (fake payment, admin approval required)**

1. Free quota used → posting is blocked.
2. Owner picks a plan → submits a fake payment: transaction ID (+ screenshot). No money moves.
3. Request status = `PENDING_APPROVAL`.
4. Admin approves → subscription `ACTIVE`, limits applied, email sent.
5. Admin rejects (with reason) → owner can resubmit.

**Company onboarding**

1. Owner signs up → verifies email → registers the company (`PENDING`).
2. Admin reviews → `VERIFIED` (can post) or `REJECTED` with a reason (owner can fix and resubmit).

**Recruiter invite**

1. Owner invites by email (seat limit checked).
2. Recruiter opens the link, sets a password, and joins the company with role `RECRUITER`.
3. One recruiter = one company at a time. A recruiter who was removed (or whose company was closed) keeps the account and can be invited by another company: on the link they type their CURRENT password (no new account). Any other existing account (seeker, owner, admin, recruiter still in a company, suspended) → 409.

**Posting a job**

1. Recruiter submits a job.
2. The `job` module checks: company `VERIFIED`, and either free posts used < 5 or active jobs < plan slots.
3. Pass → job `ACTIVE` with an expiry 60 days out. Fail → error telling the owner to choose a plan.

**Applying**

1. Seeker applies → snapshot of profile + resume saved → status `APPLIED`.
2. Recruiter opens it → `VIEWED`. Then moves it through the stages; each change is recorded and the seeker is notified.
3. No recruiter action for 14 days (reminder on day 10) → `CLOSED_NO_RESPONSE` + polite message. Counts as "no reply" in the employer score.

**Expiry**

- Jobs: reminder a few days before; auto-close at 60 days, freeing the slot. Applications stay visible.
- Subscriptions: reminder before the end date; after expiry and the grace period, no new posts. Live jobs run until their own expiry.

**Statuses**

| Entity | Values |
| --- | --- |
| User | `UNVERIFIED` → `ACTIVE`; `SUSPENDED` by admin |
| Company | `PENDING` → `VERIFIED` / `REJECTED`; `VERIFIED` ⇄ `SUSPENDED` (admin); any → `CLOSED` (final) |
| Job | `DRAFT` → `ACTIVE` → `CLOSED` / `EXPIRED`; `BLOCKED` by admin |
| Application | `APPLIED` → `VIEWED` → `SHORTLISTED` → `INTERVIEW` → `OFFERED` → `HIRED` / `REJECTED`; `WITHDRAWN` (seeker); `CLOSED_NO_RESPONSE` (auto, 14 days) |
| Payment request | `PENDING_APPROVAL` → `APPROVED` / `REJECTED` |
| Subscription | `PENDING` → `ACTIVE` → `EXPIRED` / `CANCELLED` |

## 6. Ports, database and events

| Component | Local port | Notes |
| --- | --- | --- |
| Next.js | 3000 | — |
| Kaamsathi backend (one app) | 8080 | All endpoints under `/api/...` |
| MySQL 8 | 3306 | One database `kaamsathi_db` |
| MinIO | 9000 / 9001 | Added later |

Events are Spring application events (`ApplicationEventPublisher` + `@TransactionalEventListener`, run after the transaction commits). No broker needed.

| Event | Published by | Listened by |
| --- | --- | --- |
| `CompanyVerified` | company | notification |
| `RecruiterInvited` | auth | notification |
| `JobExpiring` | job | notification |
| `ApplicationSubmitted` | application | notification |
| `ApplicationStatusChanged` | application | notification |
| `ApplicationAutoClosed` | application | notification (polite closure to the seeker) |
| `ApplicantsWaiting` | application | notification (day-10 reminder to the recruiter) |
| `PaymentApproved` (carries the subscription dates) / `PaymentRejected` | payment | notification |
| `SubscriptionExpiring` / `SubscriptionExpired` | payment | notification |
| `JobClosed` / `JobExpired` / `JobBlocked` | job | application (close waiting applications), notification |
| `CompanySuspended` / `CompanyUnsuspended` / `CompanyClosed` / `CompanyRejected` | company | job, payment, notification (recruiters are removed directly by `CompanyService`) |
| `ResponseScoresUpdated` | company | job (copies the score for search) |

## 7. Backend folder structure

```
kaamsathi/
├── backend/
│   ├── pom.xml                         # one Maven project: Boot BOM, all dependencies
│   ├── .env / .env.example             # DB + JWT + admin settings (.env gitignored)
│   ├── postman/                        # one Postman collection
│   ├── README.md                       # setup + run (later)
│   └── src/
│       ├── main/
│       │   ├── java/com/jobportal/kaamsathi/
│       │   │   ├── KaamsathiApplication.java   # main class only
│       │   │   │
│       │   │   ├── common/                     # shared, NO business logic
│       │   │   │   ├── config/      AppConfig (Clock, PasswordEncoder), CorsConfig
│       │   │   │   ├── exception/   ApiException, GlobalExceptionHandler, ErrorCode
│       │   │   │   ├── dto/         ApiError, PageResponse
│       │   │   │   ├── security/    SecurityConfig, JwtService, Role, error handlers
│       │   │   │   └── util/        small helpers (only if needed)
│       │   │   │
│       │   │   ├── auth/                       # one business module
│       │   │   │   ├── controller/  SignupController, AuthController, InviteController, UserAdminController, AdminAccountController
│       │   │   │   ├── service/     SignupService, LoginService, TokenService, UserService, VerificationService,
│       │   │   │   │                AccountService, InviteService, AdminSeeder, AdminAccountService, MainAdmin, CompanyVerificationCheck
│       │   │   │   ├── repository/  UserRepository, RefreshTokenRepository, VerificationTokenRepository,
│       │   │   │   │                RecruiterInviteRepository
│       │   │   │   ├── entity/      User, UserStatus, RefreshToken, VerificationToken, TokenType,
│       │   │   │   │                RecruiterInvite, InviteStatus
│       │   │   │   ├── dto/         *Request (Signup, Login, Refresh, VerifyEmail, ResendOtp, ForgotPassword, ResetPassword, CreateAdmin,
│       │   │   │   │                DeleteAccount, Invite, AcceptInvite), UserResponse, TokenResponse, InviteResponse
│       │   │   │   ├── mapper/      entity → DTO (only if needed)
│       │   │   │   └── event/       events this module publishes (later)
│       │   │   │
│       │   │   ├── company/   seeker/   job/   masterdata/   application/
│       │   │   └── payment/   file/   notification/   admin/
│       │   │                  (each uses the same inner folders as auth/,
│       │   │                   plus scheduler/ where needed)
│       │   │
│       │   └── resources/
│       │       ├── application.yml            # common settings
│       │       ├── application-dev.yml        # local dev profile (when needed)
│       │       ├── db/migration/              # V1__..., V2__... (one Flyway folder)
│       │       └── templates/email/           # email templates (later)
│       └── test/java/com/jobportal/kaamsathi/ # same folders as main
└── frontend/                           # Next.js (later)
```

Create a folder only when its first file comes.

**Request journey through the layers:** `controller` (HTTP in/out, validation) → `service` (business rules, transactions) → `repository` (database) → `entity` (table row). DTOs carry data in and out; entities never leave the service layer.

### Frontend structure (Phase 6)

Stack and rules: `frontend/CLAUDE.md` (Next.js 16, AntD v6, RTK Query, styled-components; BFF keeps tokens in httpOnly cookies).

```
frontend/src/
├── app/                # routes only (thin page.tsx → feature component)
│   ├── api/            # BFF route handlers (login, logout, [...path] proxy to the backend)
│   ├── (auth)/         # login, register (+ OTP box), forgot/reset-password, accept-invite, session-expired
│   ├── (public)/       # home, jobs, jobs/[id], companies/[id]
│   └── (protected)/    # seeker/…, employer/…, admin/… (layout = guard + shell)
├── components/         # shared: layout/, ui/
├── features/<module>/  # api/ components/ hooks/ styles/ types/ utils/ index.ts
├── config/  lib/ (lib/server/ = server-only)  store/  styles/  types/
└── proxy.ts            # optimistic role guard (no session logic)
```

## 8. Conventions (must follow)

- **Module first, then layers.** Top level = business modules (`auth`, `job`…); inside each module = layer folders (`controller/`, `service/`, `repository/`, `entity/`, `dto/` (flat: `...Request` and `...Response` side by side), `mapper/`, `event/`). Only the folders a module needs; lowercase singular names.
- **Module borders.** A module owns its tables; only its own `repository/` reads or writes them. Other modules call its `service/`, never its `repository/` or `entity/`.
- **`common` holds no business logic.** Only error format, security setup and shared config.
- **Flyway owns the schema.** `spring.jpa.hibernate.ddl-auto=validate`. Never change a migration that has already run; add a new one.
- **Credentials come from `backend/.env`** (`DB_USER`, `DB_PASSWORD`, JWT key paths, admin email/password). Never hard-code them.
- **Consistent API errors** through the global exception handler in `common/exception`.
- **Payments are fake.** No payment gateway. Every subscription needs admin approval.
- **No Docker, no deployment, no CI/CD** for now. Everything runs locally from the IDE.

## 9. Development phases

| Phase | Scope | Done when |
| --- | --- | --- |
| 0 | Backend skeleton (one app) | `mvn clean install` passes; app starts and `/actuator/health` is UP |
| 1 | Auth module + security | Users of all 4 roles can sign up, log in and refresh tokens; protected endpoints reject requests without a valid token |
| 2 | company, job, masterdata: companies, verification, recruiters, jobs, free quota, job search | A verified company can post up to 5 jobs; seekers can search them |
| 3 | Seeker profile, resume upload, apply, recruiter pipeline | A seeker applies and a recruiter moves them through the stages |
| 4 | Plans, fake checkout, admin approval, subscriptions | An approved payment raises the company's limits |
| 5 | Events, notifications, schedulers, admin dashboard, audit log, 14-day auto-closure, employer response score + search boost | Emails and in-app alerts fire; jobs expire after 60 days; silent applications close after 14 days; employer scores show and affect ranking |
| 6 | Next.js frontend | All flows usable from the browser |
| 7 (LAST) | AI features for seekers (free APIs): resume assistant, smart job match, mock interview | See "Phase 7 notes" below |

**Phase 7 notes (AI, planned 2026-11-17, built LAST):** module `ai` (one OpenAI-compatible `RestClient`; Gemini primary → Groq fallback on 429 / 5xx / timeout; keys `GEMINI_API_KEY`, `GROQ_API_KEY` in `.env` only; per-user daily limit in DB, default 20/day + 2 mock interviews/day; result cache in DB keyed by SHA-256 of prompt version + inputs + updatedAt dates; prompts in `resources/prompts/`; PII redaction (email, phone, address) before sending; JSON reply validated, one retry, then friendly error; tests with mocked HTTP). Features: resume assistant in `seeker` (PDFBox / POI text extraction, one AI call → suggested profile (user edits, not auto-saved) + review; "never invent" in prompt AND checked in code), smart match in `job` (code-only match % + recommended list; AI "Why do I match?" on click, cached per user + job), mock interview in new module `interview` (5 questions, per-answer feedback, summary, saved sessions). Open decisions: projects/certifications in profile or review-only; AI consent checkbox (Gemini free tier may use data, DPDP); `RestClient` vs Spring AI.

Work on one phase at a time. Do not start a phase until the previous one meets its "done when".

## 10. Current status

2026-11-13: architecture changed from microservices to a modular monolith. All old code and the old database were removed; the backend is rebuilt from Phase 0, step by step while learning.
2026-11-15: Phase 0 done (skeleton, DB, Flyway, error handling, Actuator). Phase 1 done (all auth features in §4; recruiter invite success path needs Phase 2 companies). Phase 2 `company` module done (register, edit/resubmit, admin verify/reject, team list/remove, transfer ownership; invites need a VERIFIED company). `masterdata` done (skills, industries, job categories, cities; public GET lists + admin manage). 2026-11-15: app renamed HireBuddy → Kaamsathi.
2026-11-16: `job` module done (post with free quota 5, edit/close/reopen, FULLTEXT search + job page, saved jobs) → Phase 2 done. Email verification changed to a 6-digit OTP. Main admin can add admins and manage users (`/api/admin/...`). Phase 3 started: `file` module (local disk storage, type + size checks) and seeker profile (`GET/PUT /api/seekers/me`, education + experience). 2026-11-17: profile photo (every user) + resume upload done. New "no ghosting" features added to the idea (user OK): application tracker with `VIEWED`, 14-day auto-closure, public employer response score, score boost in search. `application` module started: apply (`POST /api/jobs/{jobId}/apply`, profile + resume snapshot, one per job, no re-apply), `GET /api/applications/mine`, `POST /api/applications/{id}/withdraw`.
2026-11-19: recruiter pipeline done → **Phase 3 done**: applicants list (`GET /api/jobs/{jobId}/applications`), open = `VIEWED` (`GET /api/company/applications/{id}`, frozen resume download), stage moves with status history + `first_response_at` (`POST …/{id}/status`), private notes + one shared 1–5 rating (`…/notes`, `…/rating`). Next: Phase 4 (plans + fake payment).
2026-11-21: **Phase 4 done** (`payment` module): plans (`GET /api/plans`, admin `/api/admin/plans`), fake payment with optional screenshot (`POST /api/payments`, `GET /api/payments/mine`), admin queue (`GET /api/admin/payments/pending`, `POST …/{id}/approve|reject`), subscriptions (limits copied from the plan; renewal starts when the current period ends), limits (plan: live jobs < job slots, recruiters + open invites < seats; free: 5 posts lifetime, 1 recruiter; 3-day grace), `GET /api/companies/me/subscription`. Next: Phase 5.
2026-11-21: **Phase 5 done**: `notification` module (bell: `GET /api/notifications`, unread-count, read, read-all; emails through an `EmailSender` interface, console for now), events after commit for every flow in §6 (+ `JobBlocked`, `JobClosed`, `ResponseScoresUpdated`), hourly schedulers (job 60-day expiry + 3-day reminder, day-10 applicant reminder, day-14 `CLOSED_NO_RESPONSE`, job closed/expired closes waiting applications, plan status sync + 3-day reminder), daily employer response score (on companies, copied to jobs for a gentle search boost, badge on every job card), admin job moderation (`/api/admin/jobs` block/unblock), audit log of every successful admin write (`GET /api/admin/audit-log`), `GET /api/admin/dashboard`. Next: Phase 6 (frontend).
2026-11-22: companies can be `SUSPENDED` / `CLOSED` (V26), extra fields for the admin screens (V27), every account has a `fullName` (V28). **Phase 6 started**: frontend setup, auth screens, app shell, admin master data / plans / users / jobs.
Current status and next steps: `backend/CLAUDE.md` → Progress / Next (backend), `frontend/CLAUDE.md` → Progress (frontend).
