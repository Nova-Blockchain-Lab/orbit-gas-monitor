import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { getL3Web3 } from "../utils/rpc.js";
import { ARB_GAS_INFO, FEE_COLLECTOR } from "../config/addresses.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ABI_PATH = join(__dirname, "../../abi/ArbGasInfo.json");

let _abi: any[] | null = null;

function getAbi(): any[] {
  if (!_abi) {
    _abi = JSON.parse(readFileSync(ABI_PATH, "utf-8"));
  }
  return _abi!;
}

export interface L3Data {
  pricePerL2Tx: string;
  pricePerL1CalldataUnit: string;
  pricePerStorageUnit: string;
  pricePerL2Gas: string;
  pricePerL1Surplus: string;
  pricePerL2SurplusGas: string;
  gasPrice: string;
  l1BaseFeeEstimate: string;
  minimumGasPrice: string;
  blockNumber: number;
  feeCollectorBalance: string;
}

export async function collectL3(): Promise<L3Data> {
  const web3 = getL3Web3();
  const contract = new web3.eth.Contract(getAbi(), ARB_GAS_INFO);

  const [prices, l1BaseFee, minGasPrice, gasPrice, blockNumber, feeBalance] =
    await Promise.all([
      contract.methods.getPricesInWei().call() as Promise<Record<string, bigint>>,
      contract.methods.getL1BaseFeeEstimate().call() as Promise<bigint>,
      contract.methods.getMinimumGasPrice().call() as Promise<bigint>,
      web3.eth.getGasPrice(),
      web3.eth.getBlockNumber(),
      web3.eth.getBalance(FEE_COLLECTOR),
    ]);

  // getPricesInWei returns a tuple-like object with numeric keys 0-5
  return {
    pricePerL2Tx: String(prices[0]),
    pricePerL1CalldataUnit: String(prices[1]),
    pricePerStorageUnit: String(prices[2]),
    pricePerL2Gas: String(prices[3]),
    pricePerL1Surplus: String(prices[4]),
    pricePerL2SurplusGas: String(prices[5]),
    gasPrice: String(gasPrice),
    l1BaseFeeEstimate: String(l1BaseFee),
    minimumGasPrice: String(minGasPrice),
    blockNumber: Number(blockNumber),
    feeCollectorBalance: String(feeBalance),
  };
}
