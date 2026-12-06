-- V28: every account gets a name (asked at signup, invite accept and admin create; editable on /me).
-- Old accounts: seekers take the name from their saved profile; others stay NULL until they set it.
-- NEVER edit this file after it has run. Add V29__... for changes.

ALTER TABLE users ADD COLUMN full_name VARCHAR(100) NULL AFTER email;

UPDATE users u JOIN seeker_profiles p ON p.user_id = u.id SET u.full_name = p.full_name;
