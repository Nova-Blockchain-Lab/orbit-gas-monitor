import { config } from "dotenv";
config();

import {
  getLatestSnapshot,
  getOldestSnapshotInWindow,
  getSnapshotCount,
  closeDb,
} from "../services/storage.js";
import { weiToEth, weiToGwei, padRight, padLeft } from "../utils/format.js";

const hours = parseFloat(
  process.argv.find((a) => a.startsWith("--hours="))?.split("=")[1] ?? "24"
);

function line(label: string, value: string): void {
  console.log(`  ${padRight(label, 30)} ${value}`);
}

function main(): void {
  const current = getLatestSnapshot();
  if (!current) {
    console.log("No snapshots found. Run `npm run dev -- --once` first.");
    closeDb();
    process.exit(0);
  }

  const count = getSnapshotCount();

  console.log("\n=== Nova Cidade L3 — Orbit Monitor Report ===\n");
  console.log(`  Snapshot ID: ${current.id}  |  Total: ${count}  |  Time: ${current.timestamp} UTC\n`);

  console.log("--- L3 Gas Prices (ArbGasInfo.getPricesInWei) ---");
  line("perL2Tx", `${current.l3PricePerL2Tx} wei (${weiToGwei(current.l3PricePerL2Tx)} Gwei)`);
  line("perL1CalldataUnit", `${current.l3PricePerL1CalldataUnit} wei (${weiToGwei(current.l3PricePerL1CalldataUnit)} Gwei)`);
  line("perStorageUnit", `${current.l3PricePerStorageUnit} wei (${weiToGwei(current.l3PricePerStorageUnit)} Gwei)`);
  line("perL2Gas", `${current.l3PricePerL2Gas} wei`);
  line("perL1Surplus", `${current.l3PricePerL1Surplus} wei`);
  line("perL2SurplusGas", `${current.l3PricePerL2SurplusGas} wei`);

  console.log("\n--- L3 Other ---");
  line("eth_gasPrice", `${current.l3GasPrice} wei (${weiToGwei(current.l3GasPrice)} Gwei)`);
  line("L1 base fee estimate", `${current.l3L1BaseFeeEstimate} wei (${weiToGwei(current.l3L1BaseFeeEstimate)} Gwei)`);
  line("Minimum gas price", `${current.l3MinimumGasPrice} wei`);
  line("Block number", `${current.l3BlockNumber}`);
  line("Fee collector balance", `${weiToEth(current.l3FeeCollectorBalance)} ETH`);

  console.log("\n--- L2 (Arbitrum Sepolia) ---");
  line("Gas price", `${weiToGwei(current.l2GasPrice)} Gwei`);
  line("Batch poster balance", `${weiToEth(current.l2BatchPosterBalance)} ETH`);
  line("Staker balance", `${weiToEth(current.l2StakerBalance)} ETH`);
  line("Batch count", `${current.l2BatchCount}`);

  // Trends
  const oldest = getOldestSnapshotInWindow(hours);
  if (oldest && oldest.id !== current.id) {
    const t1 = new Date(oldest.timestamp + "Z").getTime();
    const t2 = new Date(current.timestamp + "Z").getTime();
    const windowHrs = (t2 - t1) / 3_600_000;

    if (windowHrs > 0) {
      const batchDelta = current.l2BatchCount - oldest.l2BatchCount;
      const batchRate = batchDelta / windowHrs;

      const feeNow = BigInt(current.l3FeeCollectorBalance);
      const feeOld = BigInt(oldest.l3FeeCollectorBalance);
      const feeRevenue = feeNow - feeOld;

      const posterOld = BigInt(oldest.l2BatchPosterBalance);
      const posterNow = BigInt(current.l2BatchPosterBalance);
      // Spending = old - new (balance decreases as it spends).
      // Can go negative if topped up during window.
      const posterSpending = posterOld - posterNow;

      const avgCostPerBatch = batchDelta > 0 && posterSpending > 0n
        ? posterSpending / BigInt(batchDelta)
        : 0n;

      console.log(`\n--- Trends (${windowHrs.toFixed(1)}h window, ${oldest.id}→${current.id}) ---`);
      line("Batches posted", `${batchDelta} (${batchRate.toFixed(2)}/hr)`);
      line("L3 blocks", `${current.l3BlockNumber - oldest.l3BlockNumber}`);
      line("Fee revenue (L3 ETH)", `${weiToEth(feeRevenue > 0n ? feeRevenue : 0n)} ETH${feeRevenue < 0n ? " (negative — claimed?)" : ""}`);
      line("Batch poster spending (L2)", `${weiToEth(posterSpending > 0n ? posterSpending : 0n)} ETH${posterSpending < 0n ? " (negative — topped up?)" : ""}`);
      if (avgCostPerBatch > 0n) {
        line("Avg cost per batch", `${weiToEth(avgCostPerBatch)} ETH (${weiToGwei(avgCostPerBatch)} Gwei)`);
      }

      // Net P/L caveat: fee revenue is L3 ETH, spending is L2 ETH
      if (feeRevenue > 0n && posterSpending > 0n) {
        const net = feeRevenue - posterSpending;
        line("Net P/L (cross-chain*)", `${net >= 0n ? "+" : "-"}${weiToEth(net >= 0n ? net : -net)} ETH`);
        console.log("  * Fee revenue is L3 ETH, spending is L2 ETH — not directly comparable without bridging.");
      }
    }
  } else {
    console.log(`\n  (Need 2+ snapshots within ${hours}h for trend data)`);
  }

  console.log("");
  closeDb();
}

main();
