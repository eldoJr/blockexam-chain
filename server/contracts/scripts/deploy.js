// Deploy ExamRegistry. Usage:
//   RPC_URL=https://rpc-amoy.polygon.technology CHAIN_PRIVATE_KEY=0x... npm run deploy
// Then put the printed REGISTRY_ADDRESS in server/backend/.env with CHAIN_MODE=evm.
import { readFileSync } from 'node:fs';
import { ContractFactory, JsonRpcProvider, Wallet, formatEther } from 'ethers';

const { RPC_URL, CHAIN_PRIVATE_KEY } = process.env;
if (!RPC_URL || !CHAIN_PRIVATE_KEY) {
  console.error('Set RPC_URL and CHAIN_PRIVATE_KEY (a funded deployer key; never commit it).');
  process.exit(1);
}

const artifact = JSON.parse(readFileSync(new URL('../build/ExamRegistry.json', import.meta.url), 'utf8'));
const provider = new JsonRpcProvider(RPC_URL);
const wallet = new Wallet(CHAIN_PRIVATE_KEY, provider);
const { chainId } = await provider.getNetwork();

console.log(`Deploying from ${wallet.address} on chain ${chainId} (balance ${formatEther(await provider.getBalance(wallet.address))})`);
const contract = await new ContractFactory(artifact.abi, artifact.bytecode, wallet).deploy();
const receipt = await contract.deploymentTransaction().wait(1);
console.log(`ExamRegistry deployed in block ${receipt.blockNumber}`);
console.log(`REGISTRY_ADDRESS=${await contract.getAddress()}`);
