import { collectL3 } from "./l3-collector.js";
import { collectL2 } from "./l2-collector.js";
import { insertSnapshot } from "./storage.js";
import type { Snapshot } from "../types/index.js";

export async function collectAndStore(): Promise<void> {
  const startMs = Date.now();

  const [l3, l2] = await Promise.all([collectL3(), collectL2()]);

  const snapshot: Snapshot = {
    timestamp: new Date().toISOString(),
    l3PricePerL2Tx: l3.pricePerL2Tx,
    l3PricePerL1CalldataUnit: l3.pricePerL1CalldataUnit,
    l3PricePerStorageUnit: l3.pricePerStorageUnit,
    l3PricePerL2Gas: l3.pricePerL2Gas,
    l3PricePerL1Surplus: l3.pricePerL1Surplus,
    l3PricePerL2SurplusGas: l3.pricePerL2SurplusGas,
    l3GasPrice: l3.gasPrice,
    l3L1BaseFeeEstimate: l3.l1BaseFeeEstimate,
    l3MinimumGasPrice: l3.minimumGasPrice,
    l3BlockNumber: l3.blockNumber,
    l3FeeCollectorBalance: l3.feeCollectorBalance,
    l2GasPrice: l2.gasPrice,
    l2BatchPosterBalance: l2.batchPosterBalance,
    l2StakerBalance: l2.stakerBalance,
    l2BatchCount: l2.batchCount,
  };

  insertSnapshot(snapshot);

  const elapsed = ((Date.now() - startMs) / 1000).toFixed(1);
  console.log(
    `[Monitor] Snapshot saved — L3 block ${l3.blockNumber}, ` +
    `L2 batches ${l2.batchCount}, took ${elapsed}s`
  );
}
