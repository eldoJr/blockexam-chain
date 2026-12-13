# Database

SQLite, created at `server/data/blockexam.db` by the API (`DATABASE_PATH` to change it). The schema lives in [../backend/src/db/schema.sql](../backend/src/db/schema.sql) and is applied on start. WAL mode, foreign keys on. The database file is git-ignored.

Plaintext questions and raw keys are never stored.

| Table | Holds | Notes |
| --- | --- | --- |
| `users` | Accounts and roles | scrypt password hashes, failed-login counter, lockout time |
| `otp_challenges` | One-time codes | Only an HMAC of the code; single use, 5 minutes, 5 attempts |
| `sessions` | Signed-in sessions | One row per JWT `jti`, so logout and revocation are immediate |
| `papers` | Paper metadata and ciphertext | AES-256-GCM `ciphertext`, `iv`, `auth_tag`, the `content_hash` and the chain transaction |
| `key_shards` | Shamir shards of each data key | 5 per paper, each wrapped with its custodian's key. Deleted on revocation |
| `custody_events` | Chain of custody | Generation, encryption, anchoring, time-lock, release, every open |
| `audit_log` | Hash-chained audit trail | `hash = sha256(prev_hash ‖ entry)`. Triggers reject UPDATE and DELETE |
| `audit_anchors` | On-chain anchors of the audit head | Sequence number, head hash, transaction |
| `alerts` | Security alerts | Deduplicated per key; dismissed alerts are kept, only hidden |
| `ledger_blocks`, `ledger_txs` | Local ledger (`CHAIN_MODE=local`) | Ed25519-signed, hash-linked; triggers reject edits |
| `ledger_registry` | Local ExamRegistry state | Only written together with a ledger block |

Reset everything with `npm run seed -- --reset` in `server/backend`.
