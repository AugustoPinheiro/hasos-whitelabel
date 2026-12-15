/** Database schema. Idempotent: applied on every server start (instrumentation.ts). */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
  id                  TEXT PRIMARY KEY,
  email               TEXT NOT NULL UNIQUE,
  name                TEXT NOT NULL,
  password_hash       TEXT NOT NULL,
  abacate_customer_id TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL
);

-- "Esqueci minha senha": single-use links valid for 1 hour. Only the token's
-- hash is stored, like sessions.
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash  TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ
);

-- A customer's WhatsApp number = one monthly AbacatePay subscription.
-- status: checkout (waiting for the first payment) → trial | active
--         → past_due (a charge failed, AbacatePay is retrying) → cancelled.
CREATE TABLE IF NOT EXISTS numbers (
  id                TEXT PRIMARY KEY,
  customer_id       TEXT NOT NULL,
  status            TEXT NOT NULL DEFAULT 'checkout',
  with_trial        BOOLEAN NOT NULL DEFAULT false,
  checkout_id       TEXT UNIQUE,
  checkout_url      TEXT,
  subscription_id   TEXT,
  trial_ends_at     TIMESTAMPTZ,
  hasos_instance_id TEXT UNIQUE,
  provisioning_at   TIMESTAMPTZ,
  cancelled_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at        TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS numbers_customer_idx ON numbers (customer_id);

-- E-mails already sent (one per key, so retries and re-runs never repeat one).
CREATE TABLE IF NOT EXISTS emails_sent (
  key     TEXT PRIMARY KEY,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Small key/value store (e.g. the AbacatePay product ids this app created).
CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;
