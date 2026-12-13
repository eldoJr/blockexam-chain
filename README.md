<div align="center">

<img src="server/web/public/favicon.svg" alt="" width="56" height="56" />

# BlockExam

**Exam papers that nobody can read before the exam, and proof that nobody did.**

![Node.js 24+](https://img.shields.io/badge/node-%E2%89%A524-333333?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-333333?style=flat-square)
![Solidity](https://img.shields.io/badge/Solidity-0.8.39-333333?style=flat-square)
![Tests](https://img.shields.io/badge/tests-21%20%2B%202%20EVM%20passing-008580?style=flat-square)
![License](https://img.shields.io/badge/license-proprietary-333333?style=flat-square)

</div>

![BlockExam overview](docs/screenshots/overview.png)

## The problem

A question paper passes through many hands before an exam: setters, moderators, printers, couriers, invigilators. One leak cancels the exam for everyone, and afterwards nobody can prove where it came from.

BlockExam removes the people from that path. Papers are generated, encrypted and locked by software, a smart contract decides when they can be opened, and every step is recorded in a log that cannot be quietly edited.

## How it works

```mermaid
flowchart LR
    A[Generate questions] --> B[Encrypt<br/>AES-256-GCM]
    B --> C[Split key<br/>3 of 5 custodians]
    C --> D[Hash ciphertext<br/>SHA-256]
    D --> E[Anchor hash and<br/>opening time on chain]
    E --> F{Exam time?}
    F -- before --> G[Contract refuses<br/>alert raised]
    F -- after --> H[Rebuild key, verify hash,<br/>open, record on chain]
```

1. **Generate.** Questions are written by an AI model, or by the built-in offline generator, and checked automatically. No person sees them.
2. **Encrypt.** The paper is encrypted with a fresh AES-256-GCM key. The ciphertext is bound to the paper's id, code and opening time.
3. **Split the key.** The key is split with Shamir secret sharing into five shards for five custodians. Any three rebuild it; two are useless.
4. **Anchor.** The SHA-256 hash of the stored ciphertext and the opening time are written to the `ExamRegistry` smart contract. The contract has no function to change the opening time, so it can never be moved earlier.
5. **Open at exam time.** Opening a paper first asks the contract. Before the opening time it refuses, and the attempt is logged and raised as a critical alert. After it, the stored bytes are checked against the on-chain hash, the key is rebuilt and the open is recorded on chain.

Revoking a paper destroys its key shards, so it can never be opened. The audit log is hash-chained and its head is anchored on chain every minute, so any edited or deleted entry is detectable.

## Screenshots

| | |
| --- | --- |
| ![Sign in](docs/screenshots/sign-in.png) | ![Sealing a paper](docs/screenshots/paper-generation.png) |
| **Sign in.** Password, then a one-time code | **Paper generation.** Each sealing step streamed live from the API |
| ![Early access refused](docs/screenshots/custody-refused.png) | ![Released paper opened](docs/screenshots/paper-opened.png) |
| **Custody.** The time-lock refuses an early open and raises an alert | **Released paper.** Opened after its time-lock, recorded in block 9 |
| ![Integrity check](docs/screenshots/custody-verified.png) | ![Audit proof](docs/screenshots/audit-proof.png) |
| **Verify integrity.** Ciphertext, opening time and key shards checked against the chain | **Audit log.** Proof that an entry is unchanged and anchored on chain |
| ![Smart contracts](docs/screenshots/smart-contracts.png) | ![Security alerts](docs/screenshots/security-alerts.png) |
| **Smart contracts.** Every time-lock read back from the registry | **Security alerts.** Raised by the contract, sign-in protection and integrity checks |
| ![System health](docs/screenshots/system-health.png) | ![Dark theme](docs/screenshots/overview-dark.png) |
| **System health.** Ledger verification, services and background jobs | **Dark theme.** Follows the system setting, or set it in the account menu |

All screenshots show the running application with data from the real API.

## Quick start

Requires Node.js 24 or newer. Nothing else: the database is SQLite and the default blockchain runs inside the API.

```bash
# API
cd server/backend
npm install
npm run seed        # demo users and six sealed papers
npm run dev         # http://localhost:4000/api

# Web app, in a second terminal
cd server/web
npm install
npm run dev         # http://localhost:5173
```

Sign in with any account below. The password for all of them is `BlockExam-2026`, and in demo mode the one-time code is shown on screen.

| Role | Email | Can |
| --- | --- | --- |
| Exam registrar | `registrar@blockexam.dev` | Create, revoke and open papers, read the audit log |
| Examiner | `examiner@blockexam.dev` | Open released papers with the answer key |
| Invigilator | `invigilator@blockexam.dev` | Open released papers without the answer key |
| Auditor | `auditor@blockexam.dev` | Audit log, proofs and alerts. Cannot open papers |
| Administrator | `admin@blockexam.dev` | Manage papers and alerts. Cannot open papers |

### A five-minute demo

1. **Seal a paper.** In *Paper generation*, create a paper and watch the five steps complete.
2. **Try to open it early.** In *Custody*, select a sealed paper and choose *Open paper*. The contract refuses, and *Security alerts* shows a critical alert.
3. **Watch a release.** The seed creates `CHEM-110`, which opens about a minute after seeding, and `CS-205`, which opens after three minutes. Once released, open it and see the open recorded on chain.
4. **Check the evidence.** Use *Verify integrity* on any paper, then *Verify against chain* on any entry in the *Audit log*.

## Architecture

```mermaid
flowchart TB
    subgraph Web["server/web  ·  React 19"]
        UI[Pages] --> Client[Typed API client]
    end
    subgraph API["server/backend  ·  Node.js, Express 5"]
        Routes[Routes and RBAC] --> Papers[Paper service]
        Routes --> Auth[Auth service]
        Papers --> AI[Question generator]
        Papers --> Crypto[AES-GCM, Shamir, HKDF]
        Papers --> Chain[Chain adapter]
        Papers --> Audit[Hash-chained audit log]
        Jobs[Scheduler] --> Papers
        Jobs --> Audit
    end
    Client -- "/api, HttpOnly cookie" --> Routes
    API --> DB[(SQLite)]
    Chain --> Local[Built-in signed ledger]
    Chain --> EVM[ExamRegistry.sol on an EVM chain]
```

```
server/
  backend/     API: auth, papers, audit, alerts, chain adapters, scheduler, tests
  contracts/   ExamRegistry.sol, compile and deploy scripts
  web/         React app: pages, design tokens, components
  data/        SQLite database (created on first run, git-ignored)
docs/
  screenshots/
```

**Two blockchain modes, one set of rules.** By default the API uses a built-in ledger: every state change is a block, signed with Ed25519 and linked to its parent, and the whole chain is re-verified by the health check. Set `CHAIN_MODE=evm` to use the Solidity contract on Polygon Amoy or any EVM network instead. Both modes enforce the same rules and pass the same tests.

## Security model

| Threat | Defence |
| --- | --- |
| Someone opens a paper early | The contract refuses before the opening time; nothing in the API can override it. The attempt is logged and raised as a critical alert |
| The opening time is changed | The contract has no function to change it after registration |
| The stored paper is altered | Its SHA-256 hash is on chain and is re-checked on every open; AES-GCM also rejects any modified byte |
| A paper is compromised | Revocation is recorded on chain and all key shards are destroyed |
| The audit log is edited | Each entry's hash covers the previous one, the database rejects edits and deletes, and the head is anchored on chain |
| Stolen passwords | A one-time code is required; five failures lock the account and raise an alert |
| Session theft or cross-site requests | HttpOnly, SameSite=Strict cookie; server-side sessions that end on sign-out; foreign origins refused |

**Known limitation.** In this build the API holds all five key shards, each wrapped with a key derived from one master key. Someone with both the database and that master key could decrypt a paper early. In production each custodian should hold their own key in a separate KMS or HSM, so no single party ever holds three shards. Details are in [API.md](server/backend/API.md#threat-model-honestly).

## Technology

| Layer | Stack |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind with CSS design tokens, Motion and GSAP |
| API | Node.js 24 (TypeScript without a build step), Express 5, zod, SQLite via `node:sqlite`, pino |
| Cryptography | AES-256-GCM, Shamir secret sharing, SHA-256, HKDF, scrypt, Ed25519, all from Node `crypto` |
| Blockchain | Solidity 0.8.39, ethers v6, Hardhat as a local test chain |
| Questions | Any OpenAI-compatible model with structured output, or the offline generator |
| Auth | Password and one-time code, HS256 JWT in an HttpOnly cookie, server-side sessions |

## Testing

```bash
cd server/backend
npm test            # 21 tests: crypto, ledger, audit log, full API flows
```

The suite covers sign-in and lockout, role permissions, the full sealing pipeline, early opens refused by the time-lock, release, answer keys hidden from invigilators, revocation, and tamper detection in both the ledger and the audit log. Time is controlled with a manual clock, so time-locks are tested without waiting.

To run the real Solidity contract as well, start a local EVM and point the tests at it. Two more tests deploy `ExamRegistry` and run the whole paper flow on it:

```bash
cd server/contracts && npm install && npm run compile && npm run node      # terminal 1
cd server/backend && EVM_TEST_RPC=http://127.0.0.1:8545 npm test            # terminal 2
```

## Configuration and deployment

Everything works without configuration in development; missing secrets are generated once into `server/backend/.secrets/`. For production, set `NODE_ENV=production` and provide `JWT_SECRET`, `MASTER_KEY` and `LEDGER_SIGNING_KEY`; demo mode is then forced off. To generate questions with an AI model, set `OPENAI_API_KEY`. All options are in [.env.example](server/backend/.env.example).

To deploy the contract to Polygon Amoy and switch the API to it, follow [Deploy to Polygon Amoy](server/backend/API.md#deploy-to-polygon-amoy).

## Documentation

- [API reference](server/backend/API.md): endpoints, roles, protection model, jobs
- [Database](server/data/Database.md): tables and what each one holds
- [Smart contract](server/contracts/README.md): `ExamRegistry` functions and rules

## Roadmap

- One KMS or HSM key per custodian, so no single party can rebuild a key
- Email and SMS delivery for one-time codes, and passkey sign-in
- Deployment on Polygon PoS with a public registry address
- Bulk paper generation and multi-institution tenancy
- Printable, watermarked paper output at release time

## License

Proprietary software developed by TechMoz for educational institutions. All rights reserved.

<div align="center"><sub>© 2026 TechMoz</sub></div>
