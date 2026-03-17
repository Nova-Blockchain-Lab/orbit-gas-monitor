import { getL2Web3 } from "../utils/rpc.js";
import { BATCH_POSTER, STAKER, SEQUENCER_INBOX, BATCH_COUNT_SELECTOR } from "../config/addresses.js";

export interface L2Data {
  gasPrice: string;
  batchPosterBalance: string;
  stakerBalance: string;
  batchCount: number;
}

export async function collectL2(): Promise<L2Data> {
  const web3 = getL2Web3();

  const [gasPrice, batchPosterBal, stakerBal, batchCountHex] = await Promise.all([
    web3.eth.getGasPrice(),
    web3.eth.getBalance(BATCH_POSTER),
    web3.eth.getBalance(STAKER),
    web3.eth.call({ to: SEQUENCER_INBOX, data: BATCH_COUNT_SELECTOR }),
  ]);

  const batchCount = Number(BigInt(batchCountHex));

  return {
    gasPrice: String(gasPrice),
    batchPosterBalance: String(batchPosterBal),
    stakerBalance: String(stakerBal),
    batchCount,
  };
}
