// Compile ExamRegistry.sol with solc-js into build/ExamRegistry.json (abi + bytecode).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import solc from 'solc';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(resolve(root, 'ExamRegistry.sol'), 'utf8');

const input = {
  language: 'Solidity',
  sources: { 'ExamRegistry.sol': { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: 'paris', // widest L2 support (no PUSH0)
    outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const problems = output.errors ?? [];
for (const p of problems) console[p.severity === 'error' ? 'error' : 'warn'](p.formattedMessage);
if (problems.some((p) => p.severity === 'error')) process.exit(1);

const c = output.contracts['ExamRegistry.sol'].ExamRegistry;
mkdirSync(resolve(root, 'build'), { recursive: true });
writeFileSync(
  resolve(root, 'build/ExamRegistry.json'),
  JSON.stringify({ contractName: 'ExamRegistry', compiler: solc.version(), abi: c.abi, bytecode: '0x' + c.evm.bytecode.object }, null, 2) + '\n'
);
console.log(`Compiled ExamRegistry with solc ${solc.version()} → build/ExamRegistry.json (${c.evm.deployedBytecode.object.length / 2} bytes runtime)`);
