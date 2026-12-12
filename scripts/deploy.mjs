#!/usr/bin/env node
/**
 * Deploy PhotoTaskEscrow to GenLayer Studio Next (chain 61997).
 * Uses the throwaway deployer key in `.deployer-key` (0600, gitignored),
 * funded with test GEN via sim_fundAccount. No real money.
 *
 * Usage: node scripts/deploy.mjs
 * Writes the new contract address to `.contract-address-v2`.
 */
import { createClient, createAccount, generatePrivateKey, chains } from "genlayer-js";
import { readFileSync, writeFileSync, existsSync, chmodSync } from "fs";

const RPC = "https://studio-dev.genlayer.com/api";
const EXPLORER = "https://explorer-studio-dev.genlayer.com";
const client = createClient({ chain: chains.studioDevnet });

let key;
if (existsSync(".deployer-key")) {
  key = readFileSync(".deployer-key", "utf8").trim();
} else {
  key = generatePrivateKey();
  writeFileSync(".deployer-key", key + "\n");
  chmodSync(".deployer-key", 0o600);
  console.log("New deployer key saved to .deployer-key (0600)");
}
const account = createAccount(key);
console.log("deployer:", account.address);

const fundRes = await fetch(RPC, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "sim_fundAccount",
    params: [account.address, "0x" + (100n * 10n ** 18n).toString(16)],
  }),
});
const fundJson = await fundRes.json();
if (fundJson.error) throw new Error(`sim_fundAccount failed: ${JSON.stringify(fundJson.error)}`);
console.log("funded 100 test GEN");

const code = readFileSync("contracts/photo_task_escrow.py", "utf8");
const fees = await client.estimateTransactionFees();
console.log("fees estimated");

const hash = await client.deployContract({ account, code, fees });
console.log("deploy tx:", hash);
console.log(`${EXPLORER}/tx/${hash}`);

const decided = await client.waitForDecision({ hash, interval: 2000, retries: 180 });
const status = decided?.statusName ?? decided?.lifecycle?.outcome ?? "unknown";
console.log("status:", status);
if (String(status).toUpperCase() !== "ACCEPTED") {
  console.log(JSON.stringify(decided, null, 2).slice(0, 4000));
  throw new Error(`deploy was not ACCEPTED (status: ${status})`);
}

const tx = await client.getTransaction({ hash });
const address =
  tx?.contractAddress ?? tx?.data?.contractAddress ?? tx?.recipient ?? null;
console.log("contract address:", address);
if (!address || !/^0x[0-9a-fA-F]{40}$/.test(address)) {
  console.log("tx keys:", Object.keys(tx ?? {}));
  console.log(JSON.stringify(tx, null, 2).slice(0, 4000));
  throw new Error("could not extract contract address from deploy tx");
}
writeFileSync(".contract-address-v2", address + "\n");
writeFileSync(".deploy-tx-v2", hash + "\n");
console.log("saved .contract-address-v2 and .deploy-tx-v2");
