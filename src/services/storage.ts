import Database from "better-sqlite3";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Snapshot, SnapshotRow } from "../types/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, "../../data/monitor.db");

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma("journal_mode = WAL");
    initSchema(_db);
  }
  return _db;
}

function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL DEFAULT (datetime('now')),
      -- L3 gas (from ArbGasInfo.getPricesInWei, 6 values)
      l3_price_per_l2_tx TEXT,
      l3_price_per_l1_calldata_unit TEXT,
      l3_price_per_storage_unit TEXT,
      l3_price_per_l2_gas TEXT,
      l3_price_per_l1_surplus TEXT,
      l3_price_per_l2_surplus_gas TEXT,
      -- L3 other
      l3_gas_price TEXT,
      l3_l1_base_fee_estimate TEXT,
      l3_minimum_gas_price TEXT,
      l3_block_number INTEGER,
      l3_fee_collector_balance TEXT,
      -- L2 (Arb Sepolia)
      l2_gas_price TEXT,
      l2_batch_poster_balance TEXT,
      l2_staker_balance TEXT,
      l2_batch_count INTEGER
    );
  `);
}

export function insertSnapshot(s: Snapshot): void {
  const db = getDb();
  db.prepare(`
    INSERT INTO snapshots (
      timestamp,
      l3_price_per_l2_tx, l3_price_per_l1_calldata_unit, l3_price_per_storage_unit,
      l3_price_per_l2_gas, l3_price_per_l1_surplus, l3_price_per_l2_surplus_gas,
      l3_gas_price, l3_l1_base_fee_estimate, l3_minimum_gas_price,
      l3_block_number, l3_fee_collector_balance,
      l2_gas_price, l2_batch_poster_balance, l2_staker_balance, l2_batch_count
    ) VALUES (
      datetime('now'),
      ?, ?, ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?,
      ?, ?, ?, ?
    )
  `).run(
    s.l3PricePerL2Tx, s.l3PricePerL1CalldataUnit, s.l3PricePerStorageUnit,
    s.l3PricePerL2Gas, s.l3PricePerL1Surplus, s.l3PricePerL2SurplusGas,
    s.l3GasPrice, s.l3L1BaseFeeEstimate, s.l3MinimumGasPrice,
    s.l3BlockNumber, s.l3FeeCollectorBalance,
    s.l2GasPrice, s.l2BatchPosterBalance, s.l2StakerBalance, s.l2BatchCount,
  );
}

export function getLatestSnapshot(): SnapshotRow | null {
  const db = getDb();
  const row = db.prepare(
    "SELECT * FROM snapshots ORDER BY id DESC LIMIT 1"
  ).get() as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

export function getOldestSnapshotInWindow(hours: number): SnapshotRow | null {
  const db = getDb();
  const row = db.prepare(
    "SELECT * FROM snapshots WHERE timestamp >= datetime('now', ? || ' hours') ORDER BY id ASC LIMIT 1"
  ).get(`-${hours}`) as Record<string, unknown> | undefined;
  return row ? mapRow(row) : null;
}

export function getSnapshotCount(): number {
  const db = getDb();
  const row = db.prepare("SELECT COUNT(*) as cnt FROM snapshots").get() as { cnt: number };
  return row.cnt;
}

function mapRow(row: Record<string, unknown>): SnapshotRow {
  return {
    id: row.id as number,
    timestamp: row.timestamp as string,
    l3PricePerL2Tx: (row.l3_price_per_l2_tx as string) ?? "0",
    l3PricePerL1CalldataUnit: (row.l3_price_per_l1_calldata_unit as string) ?? "0",
    l3PricePerStorageUnit: (row.l3_price_per_storage_unit as string) ?? "0",
    l3PricePerL2Gas: (row.l3_price_per_l2_gas as string) ?? "0",
    l3PricePerL1Surplus: (row.l3_price_per_l1_surplus as string) ?? "0",
    l3PricePerL2SurplusGas: (row.l3_price_per_l2_surplus_gas as string) ?? "0",
    l3GasPrice: (row.l3_gas_price as string) ?? "0",
    l3L1BaseFeeEstimate: (row.l3_l1_base_fee_estimate as string) ?? "0",
    l3MinimumGasPrice: (row.l3_minimum_gas_price as string) ?? "0",
    l3BlockNumber: (row.l3_block_number as number) ?? 0,
    l3FeeCollectorBalance: (row.l3_fee_collector_balance as string) ?? "0",
    l2GasPrice: (row.l2_gas_price as string) ?? "0",
    l2BatchPosterBalance: (row.l2_batch_poster_balance as string) ?? "0",
    l2StakerBalance: (row.l2_staker_balance as string) ?? "0",
    l2BatchCount: (row.l2_batch_count as number) ?? 0,
  };
}

export function closeDb(): void {
  if (_db) {
    _db.close();
    _db = null;
  }
}
