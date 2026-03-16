-- Normalize legacy plan values
UPDATE "tenants"
SET "plan" = 'pro'
WHERE LOWER("plan") = 'professional';
