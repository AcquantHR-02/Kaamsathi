# Backend requests from the frontend (Phase 6)

Things the frontend screens need that the backend doesn't provide yet. Each item names the screen, what's missing
today, and a suggested shape (change names as you like — just tell us). The frontend has a fallback for every item,
so none of them block work; they make the screens complete.

Priority: **P1** = a screen is noticeably incomplete · **P2** = nice to have · **P3** = polish.

Last updated: 2026-12-06 (#1–#27 all shipped; Flyway v29).

---

## ✅ Shipped by the backend (2026-11-22) — all 14 items

All changes only ADD fields / endpoints (nothing renamed). Exact names:

| # | What shipped |
|---|---|
| 1 | `GET /api/admin/users/{id}` (ADMIN) → `{id, email, role, status, photoFileId, createdAt, company: NamedRef\|null, ownsCompany, mainAdmin, emailVerified, consentGivenAt, security: {failedLogins, maxFailedLogins, lockedUntil, activeSessions}, activity}`. `activity` depends on role (null keys are left out): SEEKER `{applications, activeApplications, savedJobs, resumes}` · COMPANY_OWNER / RECRUITER `{jobsPosted}` · ADMIN `{adminActions}`. 404 `USER_NOT_FOUND`. |
| 2 | `GET /api/admin/users` items now also have `company: {id, name} \| null`, `ownsCompany: boolean`, `mainAdmin: boolean`. |
| 3 | `GET /api/admin/admins` items have `mainAdmin: boolean` (exactly one is true; it is the `ADMIN_EMAIL` account, not "the oldest"). |
| 4 | `AuditLogResponse` + `action` (e.g. `COMPANY_VERIFIED`, `SKILL_CREATED`, `USER_DELETED`), `targetType` (`USER`, `COMPANY`, `JOB`, `PAYMENT`, `PLAN`, `SKILL`, `CITY`, `INDUSTRY`, `JOB_CATEGORY`), `targetLabel` (name snapshot; for a delete it is taken before the row is gone; for creates `targetId` is now the new item's id). Action names: `ADMIN_CREATED`, `USER_SUSPENDED/UNSUSPENDED/DELETED`, `COMPANY_VERIFIED/REJECTED`, `JOB_BLOCKED/UNBLOCKED`, `PAYMENT_APPROVED/REJECTED`, `<TYPE>_CREATED/UPDATED/DEACTIVATED/ACTIVATED` for SKILL, CITY, INDUSTRY, JOB_CATEGORY, PLAN. All three may be null on old rows → keep the fallback. |
| 5 | `PaymentRequestResponse` + `company: {id, name}` (`companyId` stays) — queue, billing history, approve / reject replies. |
| 6 | `SkillResponse`, `CityResponse`, `IndustryResponse`, `JobCategoryResponse` + `createdAt`. |
| 7 | `DashboardResponse.users.newThisWeek` (accounts made in the last 7 days), `DashboardResponse.jobs.expiringThisWeek` (ACTIVE jobs whose 60 days end in the next 7 days). |
| 8 | `GET /api/auth/invites/{token}` (public; note the `/api/auth` prefix) → `{email, companyName, invitedBy, expiresAt}`. `invitedBy` is the inviter's **email** (owners have no name in our data). Bad / used / expired → 400 `INVALID_LINK`. |
| 9 | `GET /api/auth/reset-password/{token}` (public) → `{maskedEmail: "p•••@gmail.com"}`. Bad / used / expired → 400 `INVALID_LINK`. The link stays usable. |
| 10 | `ACCOUNT_LOCKED` (429) now has `details.lockedUntil` (Instant) + header `Retry-After: <seconds>`. |
| 11 | `INVALID_OTP` after a wrong code has `details.triesLeft` (0 = code is dead, ask for a new one). No `details` for an unknown email or an expired code. |
| 12 | `GET /api/companies/{id}` (public, VERIFIED only; others 404 `COMPANY_NOT_FOUND`) → `{id, name, industry, size, location, website, logoFileId, responseScore: {replyRatePercent, basedOnApplications, newEmployer}, liveJobs, memberSince}`. |
| 13 | `PUT /api/companies/me/logo` (COMPANY_OWNER, multipart part `file`, jpeg/png/webp ≤ 2 MB → 200 `CompanyResponse`), `DELETE /api/companies/me/logo` → 204, `GET /api/companies/{id}/logo` (public image; 404 `FILE_NOT_FOUND` when none). `CompanyResponse` + `logoFileId`. Job cards do NOT carry the logo id yet — ask if needed. |
| 14 | `GET /api/admin/users?excludeSelf=true` leaves the calling admin out (default `false`). |

**Error shape:** `ApiError` may now include an optional `details` object (left out of the JSON when empty). Same 5 fields as before otherwise.

---

## ✅ Shipped by the backend (2026-12-06) — #22, #23, #25, #26, #27

All additive (nothing renamed). Date filters `from` / `to` everywhere = IST dates `yyyy-MM-dd`, both inclusive,
either alone; `from > to` → 400 `VALIDATION_FAILED` "from: must be on or before to"; a non-date → 400 `VALIDATION_FAILED`.
`totalItems` always reflects the filters. **No new error codes.** Flyway **v29** (audit `details` column).

| # | Shipped as |
|---|---|
| 22 | `PaymentRequestResponse` + `renewal: boolean`, `reviewedBy: {id, name} \| null` (name = fullName ?? email), `period: {startsAt, endsAt} \| null`. Rules: APPROVED → `period` = the subscription made from it, `renewal` = that period started after approval (an earlier one was running); PENDING → `period` = what approving NOW gives (same rule as `startSubscription`, queued renewal included), `renewal` = a period ends in the future; REJECTED → `renewal` false, `period` null. Filled on admin lists / approve / reject replies. Owner billing history (`/api/payments/mine`) also has `renewal` + `period`, but `reviewedBy` is always null there (owners don't see admin identities). `GET /api/admin/payments` + `q` (company name OR transaction ID contains, case-insensitive) |
| 23 | `GET /api/admin/audit-log` + `targetType` (`USER\|COMPANY\|JOB\|PAYMENT\|PLAN\|SKILL\|CITY\|INDUSTRY\|JOB_CATEGORY`, else 400 `VALIDATION_FAILED`), `action` (comma list, any case; unknown code = no match), `from`, `to`. `AuditLogResponse.details: String \| null`, e.g. `PENDING → VERIFIED`, `PENDING → REJECTED · Reason: …`, `PENDING_APPROVAL → APPROVED · Plan Growth · ₹2,499 · Renewal`, `Job slots 8 → 10`, `Name Java → Java SE`, create: `Name Growth · Price ₹2,499 · Duration 90 days · Job slots 10 · Recruiter seats 3`, `Owner a@x → b@y`. Built from a fixed field list (status, name, state, price, duration, slots, seats, owner, reason), never from request bodies. null for: old rows, deletes, activate/deactivate, suspend/unsuspend of users without a status change worth showing |
| 25 | `GET /api/admin/users` + `from`, `to` (joined) · `GET /api/admin/companies` + `from`, `to` (registered), `plan=ACTIVE\|NONE` (ACTIVE = running plan now, 3 grace days included; other value → 400) · `GET /api/admin/jobs` + `companyId`, `cityId`, `categoryId`, `workMode`, `jobType`, `from`, `to` (posted) · `GET /api/admin/payments` + `planId`, `from`, `to` (sent) |
| 26 | `GET /api/jobs?companyId=` (that company's live jobs, same order as search). New public `GET /api/companies?q=&industryId=&page=&size=` → `PageResponse<PublicCompanyResponse>` (same shape as `GET /api/companies/{id}`), VERIFIED only, most `liveJobs` first then name A–Z, size max 50; `industryId` = masterdata industry (unknown id → empty page). `JobSummaryResponse.company` is now `{id, name, logoFileId}` (`logoFileId` null = no logo) on every job card (search, job page, saved jobs, applications) |
| 27 | `GET /api/jobs/stats` → `{liveJobs, verifiedCompanies, jobsPostedThisWeek, applicationsAnsweredPercent}` (`jobsPostedThisWeek` = created in the last 7 days; percent = employer-score rule platform-wide: applications from 90 → 4 days ago, withdrawn left out, answered = moved/rejected within 4 days; `null` when nothing to count). `GET /api/jobs/facets` (same optional filters as `GET /api/jobs`, incl. `companyId`) → `{categories: [{id, name, count}], cities: [{id, name, count}], workModes: {ONSITE, HYBRID, REMOTE}, jobTypes: {FULL_TIME, PART_TIME, INTERNSHIP, CONTRACT}}` — lists count desc (ties by name), zeros left out; maps always have every value (0 when none). Facets apply ALL given filters, also the facet's own (with `cityId=X`, `cities` holds only X). Both public, `Cache-Control: public, max-age=300` |

---

## Admin

### 1. Admin user detail — `GET /api/admin/users/{id}` · P1 · ✅ shipped
**Screen:** Admin → Users → user detail (template `02-users/AdminUserDetail`).
**Today:** there's no endpoint for one user, so a detail page can't load by itself (on reload or from a link). The
frontend shows a small drawer built from the list row instead.
**Suggested response** (`UserResponse` + extras):
```json
{
  "id": "…", "email": "…", "role": "SEEKER", "status": "ACTIVE", "photoFileId": null, "createdAt": "…",
  "emailVerified": true,
  "consentGivenAt": "2026-10-02T14:10:00Z",
  "company": { "id": "…", "name": "TechNova Labs" },
  "security": { "failedLogins": 2, "maxFailedLogins": 5, "lockedUntil": null, "activeSessions": 2 },
  "activity": { "applications": 7, "activeApplications": 4, "savedJobs": 7, "resumes": 2 }
}
```
`company` null for seekers/admins. `activity` can be role-specific (e.g. jobs posted for recruiters).

### 2. Users list — company name + "owns a company" · P2 · ✅ shipped
**Screen:** Admin → Users table.
**Today:** `UserResponse` has no company, so the table can't show "TechNova Labs" under an owner/recruiter email,
and Delete can't be disabled in advance for an owner who still owns a company (the user only finds out from the
409 message after clicking).
**Suggested:** add to the list items `"company": NamedRef | null` and `"ownsCompany": boolean`.

### 3. Who is the main admin — explicit flag · P2 · ✅ shipped
**Screen:** Admin → Users ("Add an admin" is main-admin only; the main admin row can't be changed).
**Today:** the frontend assumes `GET /api/admin/admins` returns the main admin first (oldest). That works but is
implicit.
**Suggested:** `"mainAdmin": true` on the admin in `GET /api/admin/admins`, or `"mainAdmin": boolean` in `GET /api/auth/me`
for admins.

### 14. Users list — leave out the caller · P3 · ✅ shipped
**Screen:** Admin → Users.
**Today:** the signed-in admin's own row is hidden in the browser, so "Showing 1–10 of 40" is off by one on
pages where they don't appear.
**Suggested:** exclude the caller from `GET /api/admin/users` (or an `excludeSelf=true` param).

### 4. Audit log — say *what* was acted on · P1 · ✅ shipped
**Screens:** Admin → Audit log, Dashboard "Recent admin actions".
**Today:** `AuditLogResponse` has only `method`, `path`, `targetId`. The frontend turns method + path into words
("Verified company") but can only show the target as `#8f2c1a7e`.
**Suggested:** add `"targetType": "COMPANY" | "USER" | "JOB" | "PAYMENT" | "PLAN" | "SKILL" | …` and
`"targetLabel": "TechNova Labs"` (a snapshot taken when the action happened, so it survives renames/deletes).
Optional: `"action": "COMPANY_VERIFIED"` so the frontend doesn't parse paths.

### 5. Payments — company name · P1 · ✅ shipped
**Screens:** Admin → Payments queue, Dashboard "Payments to approve", billing history.
**Today:** `PaymentRequestResponse` has `companyId` only, so admins can't see *who* paid without another lookup.
**Suggested:** replace or add `"company": { "id": "…", "name": "TechNova Labs" }`.

### 6. Master data — added date · P3 · ✅ shipped
**Screen:** Admin → Master data (template has an "Added" column).
**Today:** `SkillResponse` / `CityResponse` / `IndustryResponse` / `JobCategoryResponse` have no date; the column is
dropped.
**Suggested:** add `"createdAt": Instant`.

### 7. Dashboard — weekly hints · P3 · ✅ shipped
**Screen:** Admin → Dashboard (template tiles say "+312 this week", "74 expire this week").
**Today:** `DashboardResponse` has totals only.
**Suggested:** `users.newThisWeek`, `jobs.expiringThisWeek`.

---

## Auth

### 8. Invite preview — `GET /api/invites/{token}` · P1 · ✅ shipped
**Screen:** Accept invite (template shows "Rakesh invited you to TechNova Labs as recruiter" + the invited email).
**Today:** no way to read an invite before accepting, so that block is dropped.
**Suggested:** public, returns `{ "email": "…", "companyName": "…", "invitedBy": "…", "expiresAt": "…" }`; 404 /
`INVALID_LINK` when expired or used.

### 9. Reset password — whose account · P3 · ✅ shipped
**Screen:** Reset password (template shows "for p•••@gmail.com").
**Today:** the reset token gives no email.
**Suggested:** `GET /api/auth/reset-password/{token}` → `{ "maskedEmail": "p•••@gmail.com" }`, or the same check
used by #8.

### 10. `ACCOUNT_LOCKED` — unlock time · P2 · ✅ shipped
**Screen:** Sign in (locked notice).
**Today:** the 429 has no time, so the frontend says a fixed "in 15 minutes".
**Suggested:** add `"lockedUntil": Instant` to that `ApiError` (or a `Retry-After` header).

### 11. `INVALID_OTP` — tries left · P3 · ✅ shipped
**Screen:** Register → email OTP.
**Today:** no count, so the "3 tries left" line is dropped.
**Suggested:** add `"triesLeft": number` to that `ApiError`.

---

## Company

### 12. Public company profile — `GET /api/companies/{id}` · P1 · ✅ shipped
**Screen:** Public company page `/companies/[id]` (Step 4) and job detail "About the company".
**Today:** only `GET /api/companies/me` (signed-in owner/recruiter) exists.
**Suggested:** public, `VERIFIED` companies only: name, industry, size, location, website, logo, `responseScore`,
live job count.

### 13. Company logo upload — `PUT /api/companies/me/logo` · P2 · ✅ shipped
**Screens:** Company profile, job cards, company page.
**Today:** no logo upload; the frontend shows initials.
**Suggested:** multipart `file`, 2 MB image (same as profile photo), plus `GET /api/companies/{id}/logo`, and
`logoFileId` in `CompanyResponse`.

---

## Round 2 (2026-11-22) — remaining admin screens · ✅ all shipped (Flyway v27)

| # | Shipped as |
|---|---|
| 15 | `ownsCompany` is false when the owner's company is CLOSED (list + detail) |
| 16 | `GET /api/admin/jobs?status=&q=&page=&size=` — `q` matches title or company name. Item = all `JobResponse` fields (flat) + `company {id, name}`, `newEmployer`, `applications` |
| 17 | `GET /api/admin/payments/{id}/screenshot` (inline, `no-store`; 404 `FILE_NOT_FOUND` when none) + `hasScreenshot` on `PaymentRequestResponse` |
| 18 | `GET /api/admin/payments?status=&companyId=&page=&size=` → `PageResponse`, newest first |
| 19 | `CompanyResponse` + `submittedAt`, `resubmitted`, `verifiedAt` (everywhere) and `owner {id, email, role, status, emailVerified}` (admin replies only: `/api/companies/pending`, `/api/admin/companies`, detail). Queue is now ordered by `submittedAt` (oldest first) |
| 20 | `GET /api/admin/companies/{id}` (any status) — all `CompanyResponse` fields (flat, incl. owner, verifiedAt) + `team [{id, email, role, status, emailVerified}]` (owner first), `plan {planId, name, endsAt, inGracePeriod} \| null`, `liveJobs`, `totalJobsPosted`, `applicationsLast90Days` |

Also new with suspend / close: `GET /api/admin/companies?status=&q=&page=&size=`, `POST /api/admin/companies/{id}/suspend|unsuspend|close|transfer-ownership`, `POST /api/companies/me/close {password}`; `CompanyResponse.statusReason`, `closedAt`; error codes `COMPANY_SUSPENDED` (message has the reason), `COMPANY_CLOSED`, `COMPANY_INVALID_STATE`; dashboard `companies.suspended`, `companies.closed`.

Found while checking the uncommitted company suspend / close work (V26) against the templates for Jobs,
Companies and Payments.

### 15. `ownsCompany` stays true after the company is CLOSED · P1 (bug) · ✅ shipped
**Screen:** Admin → Users (Delete button).
**Today:** deleting an owner of a CLOSED company is now allowed, but the list still says `ownsCompany: true`, so the
frontend keeps Delete disabled for them forever.
`auth/dto/AdminUserSummaryResponse.java:38`
```java
user.getRole() == Role.COMPANY_OWNER && companyId != null,   // ← also "company is not CLOSED"
```
Same value is copied into `AdminUserDetailResponse`.

### 16. Admin jobs list — search + names · P1 · ✅ shipped
**Screen:** Admin → Jobs (template `05-job/AdminJobs`: search box, company name, "New" employer tag,
"12 applications so far" in the Block dialog).
**Today:** `GET /api/admin/jobs` returns `JobResponse` with ids only (`companyId`, `cityId`…) and has no search.
**Suggested:** `q` param (title / company contains) and on each item `company: NamedRef`, `newEmployer: boolean`
(or `responseScore`), `applications: number`. City names come from master data on our side.

### 17. Payment screenshot — view the proof · P1 · ✅ shipped
**Screen:** Admin → Payments (approve / reject).
**Today:** no endpoint serves the uploaded screenshot, so the admin approves without seeing the proof.
**Suggested:** `GET /api/admin/payments/{id}/screenshot` (ADMIN; image / pdf, 404 `FILE_NOT_FOUND` when none) and
`hasScreenshot: boolean` on `PaymentRequestResponse`.

### 18. Admin billing history — all payments · P2 · ✅ shipped
**Screen:** Admin → Billing history (template `08-payment/AdminBillingHistory`).
**Today:** only `GET /api/admin/payments/pending`.
**Suggested:** `GET /api/admin/payments?status=&companyId=&page=&size=` (newest first, `PageResponse`).

### 19. Company verification queue — owner + resubmit info · P1 · ✅ shipped
**Screen:** Admin → Companies (template `03-company/AdminCompanies`: "Owner: vikram@… · email verified",
"Resubmitted today after rejection").
**Today:** `CompanyResponse` has only `ownerId`.
**Suggested:** `owner: {id, email, emailVerified} | null`, `submittedAt: Instant`, `resubmitted: boolean`.

### 20. Admin company detail — `GET /api/admin/companies/{id}` · P1 · ✅ shipped
**Screen:** Admin → Companies → manage (template `03-company/AdminCompanyManage`).
**Today:** the public `GET /api/companies/{id}` shows VERIFIED companies only and has no team / plan.
**Suggested:** any status, `CompanyResponse` + `verifiedAt`, `team: [{id, email, role, status}]` (also needed to pick
the new owner for transfer), `plan: {name, endsAt} | null`, `liveJobs`, `totalJobsPosted`, `applicationsLast90Days`.

**Note (no backend change):** the template's Suspend text says waiting applicants get a closing message; with the
agreed design suspend only hides jobs (close is what closes them). The frontend will change the text.

---

## Round 3 (2026-11-22) · ✅ shipped (Flyway v28)

### 21. User names in the admin Users list · P1 · ✅ shipped as `fullName` (see "Breaking" below)
**Screen:** Admin → Users table + user detail drawer.
**Today:** `AdminUserSummaryResponse` / `AdminUserDetailResponse` have no name (email only). Only seekers have one
(`SeekerProfile.fullName`, empty until they fill the profile); owners / recruiters / admins have no name field.
**Suggested:** additive `name: String | null` on both DTOs (seeker → `fullName`, others → their name once accounts
get one, else null); `q` search should also match the name.

---


### ⚠️ Breaking (2026-11-22): every account has a name — `fullName` is now REQUIRED
- `POST /api/auth/signup/seeker` and `/signup/company`, `POST /api/auth/invites/accept`, `POST /api/admin/admins` → body needs `"fullName"` (1–100 chars), else 400 `VALIDATION_FAILED` "fullName: fullName is required". **The register form, accept-invite form and Add-admin dialog must send it.**
- New `PUT /api/auth/me {"fullName"}` → 200 `UserResponse` (any role).
- `fullName` (may be `null` for very old accounts) is now in `UserResponse` (/me, team), `AdminUserSummaryResponse` (users list + detail), `UserBrief` (company `owner`, `team`). Admin users search `q` matches email OR name.

## Round 4 (2026-11-29) — admin Payments

### 22. Payment rows — renewal, reviewer, period, search · P2 · ✅ shipped
**Screen:** Admin → Payments (templates `08-payment/AdminPayments` + `AdminBillingHistory`).
**Today:** `PaymentRequestResponse` has no "Renewal" flag, no reviewer, no subscription period, and
`GET /api/admin/payments` has no text search. The frontend works out "If you approve → starts … ends …" from
`GET /api/admin/companies/{id}` `plan.endsAt` + the plan's `durationDays`, which is off when a renewal is
already queued (`PaymentService.startSubscription` uses `findLatest`, the admin `plan` is only the running one).
Search shows on the Pending tab only (client-side).
**Suggested (additive):**
- `renewal: boolean` (pending: company has a period ending in the future; approved: the period started later).
- `reviewedBy: {id, name} | null` (`fullName ?? email`).
- `period: {startsAt, endsAt} | null` — approved: the subscription made from it; pending: what approving now
  would give (same rule as `startSubscription`).
- `q` on `GET /api/admin/payments` (company name or transaction ID contains).

### 23. Audit log — action / date filters + details · P2 · ✅ shipped
**Screen:** Admin → Audit log (template `11-admin/AdminAuditLog`: filters Admin · Action · Date range, column
"Details" like "PENDING → VERIFIED", "Reason: …", "Job slots 8 → 10").
**Today:** `GET /api/admin/audit-log` filters only `adminId`, `targetId`; no request bodies are stored, so there
are no details. The frontend shows the Admin filter only and no Details column.
**Suggested (additive):**
- `targetType=` (e.g. `COMPANY`, `PAYMENT`, `USER`, `JOB`, `PLAN`, master-data types) or `action=` (comma list).
- `from=` (Instant; "last 7 / 30 days").
- `details: String | null` on `AuditLogResponse` — short, safe summary written when the action happens
  (reason text, status change, plan / amount); never passwords or tokens.

### 24. Dashboard trends — daily series · P1 · ✅ shipped (2026-11-29)
**Shipped as asked**, `GET /api/admin/dashboard/trends?days=7|30|90` (default 30), with two differences:
- Bad `days` → 400 code **`VALIDATION_FAILED`** (our only validation code; there is no `VALIDATION_ERROR`),
  message "days: must be 7, 30 or 90". A non-number (`days=abc`) is also 400.
- Hard-deleted accounts are gone from the DB, so they can't be counted (the totals don't count them either).
  Suspended accounts DO count on their signup day.
Verified: 7 / 30 / 90 points ending today IST, empty days all 0, payment counted on its approval day (created
1 Nov → approved 2 Nov shows on 2 Nov), sums match direct SQL, 4 grouped queries total (~30 ms), not audited.

**Screen:** Admin → Dashboard (trend charts: signups by role, applications, revenue; KPI sparklines).
**Today:** `GET /api/admin/dashboard` has totals only. The frontend is built against the shape below (mocked in
tests); until it ships, the trend cards say "Trends coming soon" (a 404 is treated as "not available yet").
**Suggested:** `GET /api/admin/dashboard/trends?days=7|30|90` (ADMIN; default 30; other values → 400)
```json
{
  "days": 30,
  "from": "2026-10-31",
  "to": "2026-11-29",
  "points": [
    { "date": "2026-10-31", "seekers": 12, "companyOwners": 2, "recruiters": 1,
      "applications": 40, "jobsPosted": 5, "paymentsApproved": 1, "revenueRupees": 4999 }
  ]
}
```
- One point per **IST calendar day**, `from` … `to` inclusive (today = last point, partial), oldest first,
  **zero-filled** (days with no activity still appear).
- `seekers` / `companyOwners` / `recruiters` = accounts created that day (admins left out); `applications` =
  applications submitted; `jobsPosted` = jobs created; `paymentsApproved` / `revenueRupees` = payments approved that
  day (by `reviewedAt`) and their amount.
- Read-only, so not written to the audit log.

### 25. Admin list filters · P1 · ✅ shipped
**Screens:** Admin → Users, Companies, Jobs, Payments (toolbar filters; compact layout, server paging).
**Today:** Users `q, role, status` · Companies `status, q` · Jobs `status, q` · Payments `status, companyId`. The
frontend already uses all of these (Payments company filter added 2026-11-29). Lists are server-paged, so the
filters below can't be done in the browser.
**Suggested (all additive, optional, combined with AND; existing params unchanged):**

| Endpoint | New params | Meaning |
|---|---|---|
| `GET /api/admin/users` | `from`, `to` | joined (`created_at`) in that IST date range |
| `GET /api/admin/companies` | `from`, `to` | registered (`created_at`) in range |
| | `plan=ACTIVE\|NONE` | has a running subscription right now (incl. grace) / has none |
| `GET /api/admin/jobs` | `companyId` (UUID) | jobs of one company |
| | `cityId`, `categoryId` (UUID) | same meaning as public `GET /api/jobs` |
| | `workMode`, `jobType` (enums) | same enums as public search |
| | `from`, `to` | posted (`created_at`) in range |
| `GET /api/admin/payments` | `planId` (UUID) | payments for one plan |
| | `from`, `to` | sent (`created_at`) in range |

**Rules for `from` / `to`:** IST calendar dates `yyyy-MM-dd`, **both ends inclusive** (`to=2026-11-29` includes
all of 29 Nov IST); either may be sent alone; `from > to` → 400 `VALIDATION_FAILED`
("from: must be on or before to"). Same IST conversion as #24 (`[from 00:00 IST, to+1 00:00 IST)` as UTC instants).
Bad UUID / enum → 400 as today. `totalItems` must reflect the filters (the frontend shows "Showing 1–10 of N").
**Related, already open:** Payments `q` → #22 · Audit log `targetType` / `action` / `from` → #23 (please add
`to` there too, same rules as above).

## Round 5 (2026-12-06) — public pages (Step 4)

### 26. Public company list, company jobs, logo on job cards · P2 · ✅ shipped
**Screens:** public header "Companies" link (template `05-job/Main`), company page `/companies/[id]`, job cards.
**Today:** `GET /api/companies/{id}` works (VERIFIED only), but there is no public list of companies, `GET /api/jobs`
can't filter by company, and `JobSummaryResponse.company` is `{id, name}` only (no logo). The frontend hides the
"Companies" link, shows "See all jobs" on the company page as a search, and draws initials on job cards.
**Suggested (additive):**
- `companyId` (UUID) on `GET /api/jobs` — that company's live jobs, same paging and order as search.
- `GET /api/companies?q=&industryId=&page=&size=` (public, VERIFIED only) → `PageResponse<PublicCompanyResponse>`,
  most live jobs first.
- `logoFileId: UUID | null` inside `JobSummaryResponse.company` (or a flat `companyLogoFileId`).

### 27. Home page — public stats + counts per category / city · P2 · ✅ shipped
**Screen:** public Home `/` (hero facts strip, "Browse by category"; job portals also show "Jobs in top cities"
and "Top companies hiring").
**Today:** the facts strip shows live jobs from `GET /api/jobs` `totalItems` and fixed rules (14 days, 4 days);
categories come from `GET /api/masterdata/categories` with no counts (alphabetical, empty ones included); there is
no "top cities" section because the city list has no counts to rank by.
**Suggested (public, read-only, cacheable ~5 min, additive):**
- `GET /api/jobs/stats` → `{ liveJobs, verifiedCompanies, jobsPostedThisWeek, applicationsAnsweredPercent }`
  (`applicationsAnsweredPercent` = share of applications in the last 90 days that got a recruiter move or rejection
  before auto-close; same definition as the employer score, platform-wide).
- `GET /api/jobs/facets` (same filters as `GET /api/jobs`, all optional) →
  `{ categories: [{id, name, count}], cities: [{id, name, count}], workModes: {REMOTE: n, …}, jobTypes: {FULL_TIME: n, …} }`
  — live jobs only, each list sorted by `count` desc, zero counts left out. The search page would also use it to
  show "Remote (124)" next to filters.
- "Top companies hiring" = #26 company list sorted by live jobs (no extra endpoint if #26 ships with that order).

---

## Notes for the backend team
- Error shape stays `ApiError {timestamp, status, code, message, path}`; new fields can be added next to it.
- Please keep new fields **additive** (no renames) so the current frontend keeps working.
- Tell the frontend when an item ships; we'll switch the fallback off and update the screen.
