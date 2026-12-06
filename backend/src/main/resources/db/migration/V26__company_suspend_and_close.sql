-- V26: a company is never deleted; it can be SUSPENDED (admin, undoable) or CLOSED (owner / main admin, final).
--   status_reason  why it was suspended / closed (shown to the team)
--   closed_at      when it was closed
--   owner_id       now NULLABLE + ON DELETE SET NULL: after CLOSE the owner may delete their account,
--                  the company row stays (history: jobs, applications, payments)
--   jobs.company_suspended  copy of "company is suspended" on its jobs (like employer_reply_rate),
--                  so search / job page hide them WITHOUT closing them; unsuspend shows them again
-- NEVER edit this file after it has run. Add V27__... for changes.

ALTER TABLE companies DROP CHECK ck_companies_status;
ALTER TABLE companies
    ADD CONSTRAINT ck_companies_status
        CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'CLOSED')),
    ADD COLUMN status_reason VARCHAR(500) NULL AFTER rejection_reason,
    ADD COLUMN closed_at     DATETIME(6)  NULL AFTER status_reason;

ALTER TABLE companies DROP FOREIGN KEY fk_companies_owner;
ALTER TABLE companies MODIFY owner_id CHAR(36) NULL;
ALTER TABLE companies
    ADD CONSTRAINT fk_companies_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE jobs ADD COLUMN company_suspended BOOLEAN NOT NULL DEFAULT FALSE;
