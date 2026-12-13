// Hardhat is used only as a local EVM node for integration tests and demos
// (`npm run node`). Compilation uses solc-js via scripts/compile.js.
import { defineConfig } from 'hardhat/config';

export default defineConfig({
  solidity: { version: '0.8.28', settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: 'paris' } },
});
