-- BlockExam schema. Applied idempotently on start (see db/index.ts).
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name            TEXT NOT NULL,
  role            TEXT NOT NULL CHECK (role IN ('admin', 'registrar', 'examiner', 'invigilator', 'auditor')),
  password_hash   TEXT NOT NULL,
  failed_logins   INTEGER NOT NULL DEFAULT 0,
  last_failed_at  TEXT,
  locked_until    TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_challenges (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  code_hash    TEXT NOT NULL,
  attempts     INTEGER NOT NULL DEFAULT 0,
  expires_at   TEXT NOT NULL,
  consumed_at  TEXT,
  created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,              -- JWT jti
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ip          TEXT,
  user_agent  TEXT,
  created_at  TEXT NOT NULL,
  expires_at  TEXT NOT NULL,
  revoked_at  TEXT
);

-- Question papers. Plaintext is never stored: only AES-256-GCM ciphertext.
CREATE TABLE IF NOT EXISTS papers (
  id             TEXT PRIMARY KEY,
  code           TEXT NOT NULL UNIQUE,
  subject        TEXT NOT NULL,
  questions      INTEGER NOT NULL,
  difficulty     TEXT NOT NULL CHECK (difficulty IN ('Easy', 'Medium', 'Hard')),
  duration_min   INTEGER NOT NULL DEFAULT 180,
  status         TEXT NOT NULL CHECK (status IN ('sealing', 'sealed', 'released', 'archived', 'revoked', 'failed')),
  unlock_at      TEXT NOT NULL,
  created_by     TEXT NOT NULL REFERENCES users(id),
  created_at     TEXT NOT NULL,
  ai_provider    TEXT,
  ai_model       TEXT,
  ciphertext     BLOB,
  iv             BLOB,
  auth_tag       BLOB,
  content_hash   TEXT,                       -- 0x sha256(iv || tag || ciphertext)
  chain_paper_id TEXT,                       -- bytes32 id used on chain
  chain_tx       TEXT,
  chain_block    INTEGER,
  failure        TEXT,
  revoked_at     TEXT
);
CREATE INDEX IF NOT EXISTS papers_unlock ON papers (status, unlock_at);

-- Data key split 3-of-5 (Shamir). Each shard wrapped with its custodian's key.
CREATE TABLE IF NOT EXISTS key_shards (
  paper_id    TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  idx         INTEGER NOT NULL,
  custodian   TEXT NOT NULL,
  iv          BLOB NOT NULL,
  auth_tag    BLOB NOT NULL,
  ciphertext  BLOB NOT NULL,
  PRIMARY KEY (paper_id, idx)
);

CREATE TABLE IF NOT EXISTS custody_events (
  id            TEXT PRIMARY KEY,
  paper_id      TEXT NOT NULL REFERENCES papers(id) ON DELETE CASCADE,
  stage         TEXT NOT NULL,
  actor         TEXT NOT NULL,
  detail        TEXT NOT NULL,
  at            TEXT NOT NULL,
  tx_hash       TEXT,
  block_number  INTEGER,
  verified      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS custody_paper ON custody_events (paper_id, at);

-- Append-only, hash-chained audit log: hash = sha256(prev_hash || canonical(entry)).
CREATE TABLE IF NOT EXISTS audit_log (
  seq        INTEGER PRIMARY KEY AUTOINCREMENT,
  id         TEXT NOT NULL UNIQUE,
  at         TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('auth', 'paper', 'contract', 'access', 'system')),
  action     TEXT NOT NULL,
  actor      TEXT NOT NULL,
  target     TEXT NOT NULL,
  outcome    TEXT NOT NULL CHECK (outcome IN ('ok', 'denied', 'error')),
  meta       TEXT NOT NULL DEFAULT '{}',
  prev_hash  TEXT NOT NULL,
  hash       TEXT NOT NULL UNIQUE
);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_log
BEGIN SELECT RAISE(ABORT, 'audit_log is append-only'); END;

-- Periodic anchors of the audit head hash on chain.
CREATE TABLE IF NOT EXISTS audit_anchors (
  id            TEXT PRIMARY KEY,
  to_seq        INTEGER NOT NULL,
  head_hash     TEXT NOT NULL,
  tx_hash       TEXT NOT NULL,
  block_number  INTEGER NOT NULL,
  at            TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS alerts (
  id               TEXT PRIMARY KEY,
  dedupe_key       TEXT,
  severity         TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'medium', 'low')),
  title            TEXT NOT NULL,
  detail           TEXT NOT NULL,
  source           TEXT NOT NULL,
  at               TEXT NOT NULL,
  acknowledged_at  TEXT,
  acknowledged_by  TEXT,
  dismissed_at     TEXT
);
CREATE INDEX IF NOT EXISTS alerts_open ON alerts (dismissed_at, acknowledged_at, at);

-- Local ledger (CHAIN_MODE=local): signed, hash-linked blocks, one tx per block.
CREATE TABLE IF NOT EXISTS ledger_blocks (
  number       INTEGER PRIMARY KEY,
  hash         TEXT NOT NULL UNIQUE,
  parent_hash  TEXT NOT NULL,
  timestamp    INTEGER NOT NULL,             -- unix seconds
  tx_hash      TEXT NOT NULL,
  signature    TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ledger_txs (
  hash          TEXT PRIMARY KEY,
  block_number  INTEGER NOT NULL REFERENCES ledger_blocks(number),
  method        TEXT NOT NULL,
  payload       TEXT NOT NULL
);
-- Contract state of the local ExamRegistry, derived only from ledger txs.
CREATE TABLE IF NOT EXISTS ledger_registry (
  paper_id       TEXT PRIMARY KEY,
  content_hash   TEXT NOT NULL,
  unlock_at      INTEGER NOT NULL,
  registered_at  INTEGER NOT NULL,
  revoked        INTEGER NOT NULL DEFAULT 0,
  access_count   INTEGER NOT NULL DEFAULT 0
);
CREATE TRIGGER IF NOT EXISTS ledger_blocks_no_update BEFORE UPDATE ON ledger_blocks
BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ledger_blocks_no_delete BEFORE DELETE ON ledger_blocks
BEGIN SELECT RAISE(ABORT, 'ledger is append-only'); END;
