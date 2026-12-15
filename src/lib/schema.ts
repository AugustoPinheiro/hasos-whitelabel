/** Database schema. Idempotent: applied on every server start (instrumentation.ts). */
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS customers (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  tax_id        TEXT,
  cellphone     TEXT,
  balance_cents BIGINT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash  TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL
);

-- Append-only wallet history: top-ups (+) and number charges (-).
CREATE TABLE IF NOT EXISTS ledger (
  id          TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  delta_cents BIGINT NOT NULL,
  reason      TEXT NOT NULL,
  ref         TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ledger_customer_idx ON ledger (customer_id, created_at);

-- One row per Pix QR code or card charge. provider_id = AbacatePay id.
CREATE TABLE IF NOT EXISTS payments (
  id            TEXT PRIMARY KEY,
  customer_id   TEXT NOT NULL,
  method        TEXT NOT NULL,
  amount_cents  BIGINT NOT NULL,
  provider_id   TEXT UNIQUE,
  status        TEXT NOT NULL DEFAULT 'pending',
  br_code       TEXT,
  br_code_image TEXT,
  expires_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at       TIMESTAMPTZ
);

-- A customer's WhatsApp number. hasos_instance_id = the number in your Hasos account.
CREATE TABLE IF NOT EXISTS numbers (
  id                TEXT PRIMARY KEY,
  customer_id       TEXT NOT NULL,
  hasos_instance_id TEXT UNIQUE,
  paid_until        TIMESTAMPTZ NOT NULL,
  suspended         BOOLEAN NOT NULL DEFAULT false,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at        TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS numbers_customer_idx ON numbers (customer_id);
`;
