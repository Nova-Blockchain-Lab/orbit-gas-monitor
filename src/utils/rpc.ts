import { Web3 } from "web3";
import { getEnv } from "../config/env.js";

let _l3: Web3 | null = null;
let _l2: Web3 | null = null;

export function getL3Web3(): Web3 {
  if (!_l3) {
    _l3 = new Web3(getEnv().L3_RPC);
  }
  return _l3;
}

export function getL2Web3(): Web3 {
  if (!_l2) {
    _l2 = new Web3(getEnv().L2_RPC);
  }
  return _l2;
}
