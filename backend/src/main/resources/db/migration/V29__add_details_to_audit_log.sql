-- Audit log "Details" column (frontend request #23): a short, safe summary written when the action happens,
-- e.g. "PENDING → VERIFIED", "Reason: fake company", "Job slots 8 → 10". Old rows stay NULL.
-- Built only from a fixed list of fields (status, name, price, limits, reason) — never request bodies,
-- so passwords, tokens and OTPs can't end up here.
ALTER TABLE admin_audit_log
    ADD COLUMN details VARCHAR(500) NULL AFTER target_label;

-- new filters: action / target type, newest first
CREATE INDEX ix_admin_audit_log_action ON admin_audit_log (action, created_at);
CREATE INDEX ix_admin_audit_log_target_type ON admin_audit_log (target_type, created_at);
