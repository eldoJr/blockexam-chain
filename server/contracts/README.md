# ExamRegistry contract

[ExamRegistry.sol](ExamRegistry.sol) anchors each sealed paper's hash with a time-lock, records every open, and anchors the head of the audit log. There is deliberately no function to change a paper's opening time.

| Function | Who | Rule |
| --- | --- | --- |
| `registerPaper(id, contentHash, unlockAt)` | registrar | `unlockAt` must be in the future; each id once |
| `recordAccess(id, actor)` | registrar | Reverts `PaperLocked` before `unlockAt`, `PaperRevoked` after revocation |
| `revokePaper(id)` | registrar | Permanent |
| `anchorAudit(headHash, toSeq)` | registrar | `toSeq` must increase |
| `getPaper(id)`, `isUnlocked(id)` | anyone | Views |
| `setRegistrar(account, enabled)` | owner | The deployer is owner and first registrar |

```bash
npm install
npm run compile                      # solc 0.8.39 → build/ExamRegistry.json
npm run node                         # local Hardhat EVM on :8545 for tests
RPC_URL=… CHAIN_PRIVATE_KEY=0x… npm run deploy
```

The backend's integration test deploys this contract and runs the full paper flow on it; see [../backend/API.md](../backend/API.md#tests). Hardhat is used only as a local node and pins zod 3, which `npm audit` flags; it is a dev tool and is not part of the API.
