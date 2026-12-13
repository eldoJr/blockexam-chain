# BlockExam API

Node.js API that generates exam papers, seals them so nobody can read them before the exam, and proves it. TypeScript runs directly on Node 24+ (no build step); storage is SQLite via the built-in `node:sqlite`.

## Run it

```bash
cd server/backend
npm install
npm run seed      # demo users and six sealed papers (use -- --reset to start over)
npm run dev       # http://localhost:4000/api
```

Then start the web app (`cd server/web && npm run dev`) and sign in at http://localhost:5173. Vite proxies `/api` to port 4000, so the session cookie stays same-origin.

| Role | Email | Can |
| --- | --- | --- |
| Administrator | admin@blockexam.dev | Create and revoke papers, read the audit log. Cannot open papers |
| Exam registrar | registrar@blockexam.dev | Create, revoke and open papers (with answer key), audit log |
| Examiner | examiner@blockexam.dev | Open released papers (with answer key) |
| Invigilator | invigilator@blockexam.dev | Open released papers (questions only) |
| Auditor | auditor@blockexam.dev | Audit log and proofs, alerts. Cannot open papers |

Password for all: `BlockExam-2026` (override with `SEED_PASSWORD`). With `DEMO_MODE=true` (development default) the one-time code is shown on the verification screen. The seed creates `CHEM-110`, which opens 65 seconds after seeding, and `CS-205`, which opens after 3 minutes, so you can watch a time-lock release live.

Every setting is optional in development; see [.env.example](.env.example). Missing secrets are generated once into `.secrets/` (git-ignored).

## How a paper is protected

1. **Generate.** Questions come from an OpenAI-compatible model (`OPENAI_API_KEY`) or the offline generator, which builds parameterised questions with computed answers for six subjects. Every paper is validated: four distinct options, one answer, no duplicate questions. Plaintext only exists in memory.
2. **Encrypt.** AES-256-GCM with a fresh 256-bit data key. The associated data binds the ciphertext to the paper id, code and opening time.
3. **Split the key.** Shamir secret sharing, 3 of 5. Each shard is wrapped with its custodian's key (HKDF from `MASTER_KEY`). The data key is zeroed.
4. **Hash.** SHA-256 over `iv ‖ tag ‖ ciphertext`, the exact bytes stored.
5. **Anchor and time-lock.** `ExamRegistry.registerPaper(id, hash, unlockAt)`. The contract has no function to change `unlockAt`, so the opening time can never move earlier. The API reads the record back and checks it before marking the paper sealed.

**Opening** (`POST /papers/:id/open`): the API first calls `recordAccess` on chain. Before `unlockAt` the contract reverts with `PaperLocked`; the API returns `423`, writes a denied audit entry and raises a critical alert. After it, the stored bytes are re-hashed and compared with the on-chain hash, three shards are unwrapped, the key is rebuilt, the paper decrypted, and the open is recorded on chain. Invigilators get questions without the answer key.

**Revoking** marks the paper revoked on chain and deletes all key shards (crypto-shredding), so it can never be opened.

**Audit log.** Append-only and hash-chained: `hash = sha256(prev_hash ‖ canonical(entry))`. SQLite triggers reject `UPDATE` and `DELETE`. The head hash is anchored on chain every minute. `GET /audit/:id` returns a proof: the entry hash recomputes, the chain is intact up to it, and an anchor covers it.

**Chain.** `CHAIN_MODE=local` (default) uses a built-in ledger with the same rules as the contract: one Ed25519-signed, hash-linked block per state change, re-verified by the health check. `CHAIN_MODE=evm` uses the Solidity contract in [../contracts](../contracts) on any EVM network, for example Polygon Amoy.

### Threat model, honestly

- The chain decides **when** a paper may be opened; nobody can open it early through the API, including administrators and the operator of this server.
- In this build all five key shards are held by the API, wrapped with keys derived from one master key. Someone with both the database and `MASTER_KEY` could decrypt early. In production, give each custodian their own KMS or HSM key so no single party holds three shards.
- The audit log anchor makes tampering detectable after the fact; it does not prevent someone with database access from appending false entries before an anchor.

## Endpoints

All responses are JSON. Errors are `{ "error": { "code", "message", "details?" } }`. Validation failures return `400` with field-level `details`.

### Auth

| Method | Path | Body | Notes |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | `{ email, password }` | Returns `{ challengeId, expiresAt, emailHint, devCode? }`. 5 failures in 15 min lock the account for 15 min and raise an alert |
| POST | `/api/auth/verify` | `{ challengeId, code }` | Sets `be_session` (HttpOnly, SameSite=Strict, path `/api`). Codes are single use, 5 minutes, 5 attempts |
| GET | `/api/auth/me` | | Current user |
| POST | `/api/auth/logout` | | Revokes the server-side session |

Sessions are HS256 JWTs bound to a row in `sessions`, so logout takes effect immediately. A `Authorization: Bearer` header is also accepted. State-changing requests from an origin not in `CORS_ORIGINS` are refused.

### Papers

| Method | Path | Roles | Notes |
| --- | --- | --- | --- |
| GET | `/api/papers` | all | Never includes ciphertext or keys |
| POST | `/api/papers` | registrar, admin | `{ code, subject, questions (5-100), difficulty, unlockAt, durationMinutes? }`. Returns `202`; sealing runs in the background |
| GET | `/api/papers/:id` | all | `:id` is the id or the code, e.g. `MATH-101` |
| GET | `/api/papers/:id/events` | all | Server-sent events: `stage`, then `sealed` or `failed` |
| GET | `/api/papers/:id/custody` | all | Chain of custody |
| GET | `/api/papers/:id/verify` | all | Re-hash stored bytes, compare with chain, count shards |
| POST | `/api/papers/:id/open` | registrar, examiner, invigilator | `423` before the time-lock opens |
| POST | `/api/papers/:id/revoke` | registrar, admin | `{ reason }`. Destroys key shards |

### Oversight

| Method | Path | Roles |
| --- | --- | --- |
| GET | `/api/contracts` | all. Registry info, audit anchor, every time-lock read from chain |
| GET | `/api/audit?category&outcome&q&limit&cursor&order` | admin, auditor, registrar |
| GET | `/api/audit/export.csv` | admin, auditor, registrar |
| GET | `/api/audit/verify` | admin, auditor, registrar. Recomputes the whole chain |
| GET | `/api/audit/:id` | admin, auditor, registrar. Proof for one entry |
| GET | `/api/alerts?filter=open\|acknowledged\|all` | all |
| POST | `/api/alerts/:id/ack`, `/api/alerts/ack-all`, `/api/alerts/:id/dismiss` | admin, registrar, auditor |
| GET | `/api/overview` | all. Dashboard figures |
| GET | `/api/system/health` | all. Ledger verification, audit check, services, jobs, process |
| GET | `/api/meta` | all. Subjects, chain and generator info |
| GET | `/api/healthz` | public liveness |

Alerts are raised for early access attempts (critical), tampering (critical), repeated failed sign-ins or codes (high), chain failures (high) and failed sealing (medium).

## Background jobs

| Job | Every | Does |
| --- | --- | --- |
| `release-due-papers` | 5 s | Marks papers released when the chain says the time-lock is open; archives them after the exam window |
| `anchor-audit-log` | 60 s | Anchors the audit head on chain if new entries exist |
| `verify-integrity` | 5 min | Recomputes the audit chain and verifies the ledger; raises alerts on failure |

## Tests

```bash
npm test        # 21 tests: crypto, ledger, audit log, full API flows with a manual clock
npm run typecheck
```

To run the real Solidity contract on a local EVM as well:

```bash
cd ../contracts && npm install && npm run compile && npm run node   # terminal 1
cd ../backend && EVM_TEST_RPC=http://127.0.0.1:8545 npm test          # terminal 2
```

## Deploy to Polygon Amoy

```bash
cd server/contracts
npm run compile
RPC_URL=https://rpc-amoy.polygon.technology CHAIN_PRIVATE_KEY=0x… npm run deploy
```

Put the printed `REGISTRY_ADDRESS`, `RPC_URL` and `CHAIN_PRIVATE_KEY` in `server/backend/.env` with `CHAIN_MODE=evm`. Use a dedicated, low-value key and never commit it. In production set `NODE_ENV=production`; `JWT_SECRET`, `MASTER_KEY` and `LEDGER_SIGNING_KEY` then become required and `DEMO_MODE` is forced off.

## Layout

```
src/
  server.ts        HTTP server, graceful shutdown
  app.ts           service wiring, overview and health
  config.ts        validated environment (zod)
  seed.ts          demo data through the real services
  ai/              question providers (OpenAI-compatible, offline)
  chain/           ExamRegistry adapters (local ledger, EVM via ethers)
  db/              schema.sql and SQLite helpers
  http/            routes and middleware
  jobs/            scheduler
  lib/             crypto, clock, errors, logger
  services/        auth, papers, audit, alerts, custody, events
test/              node:test suites
```
