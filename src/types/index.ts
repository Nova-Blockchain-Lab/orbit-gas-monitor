export interface Snapshot {
  timestamp: string;
  // L3 gas (from ArbGasInfo.getPricesInWei — 6 values)
  l3PricePerL2Tx: string;
  l3PricePerL1CalldataUnit: string;
  l3PricePerStorageUnit: string;
  l3PricePerL2Gas: string;
  l3PricePerL1Surplus: string;
  l3PricePerL2SurplusGas: string;
  // L3 other
  l3GasPrice: string;
  l3L1BaseFeeEstimate: string;
  l3MinimumGasPrice: string;
  l3BlockNumber: number;
  l3FeeCollectorBalance: string;
  // L2 (Arb Sepolia)
  l2GasPrice: string;
  l2BatchPosterBalance: string;
  l2StakerBalance: string;
  l2BatchCount: number;
}

export interface SnapshotRow extends Snapshot {
  id: number;
}

export interface Report {
  current: SnapshotRow;
  oldest: SnapshotRow;
  windowHours: number;
  batchRate: number;
  feeRevenue: bigint;
  batchPosterSpending: bigint;
  avgCostPerBatch: bigint;
  netPL: bigint;
}
