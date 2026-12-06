-- V27: dates for the admin verification queue + company manage page.
--   submitted_at  last time the company was sent for review (register, or resubmit after REJECTED)
--   resubmitted   true when the last submit came after a rejection ("Resubmitted today after rejection")
--   verified_at   when the admin verified it
-- Old rows: best guess from existing dates (PENDING → last update; VERIFIED / SUSPENDED → last update).
-- NEVER edit this file after it has run. Add V28__... for changes.

ALTER TABLE companies
    ADD COLUMN submitted_at DATETIME(6) NULL AFTER closed_at,
    ADD COLUMN resubmitted  BOOLEAN     NOT NULL DEFAULT FALSE AFTER submitted_at,
    ADD COLUMN verified_at  DATETIME(6) NULL AFTER resubmitted;

UPDATE companies SET submitted_at = IF(status = 'PENDING', updated_at, created_at);
UPDATE companies SET verified_at = updated_at WHERE status IN ('VERIFIED', 'SUSPENDED');

ALTER TABLE companies MODIFY submitted_at DATETIME(6) NOT NULL;
