import { ApiPromise, WsProvider } from "@polkadot/api";
import { CHAIN_A_WS } from "../const";

let apiA: ApiPromise | null = null;

export async function connectChainA(): Promise<ApiPromise> {
  if (apiA && apiA.isConnected) return apiA;

  const provider = new WsProvider(CHAIN_A_WS);
  apiA = await ApiPromise.create({ provider });

  await apiA.isReady;

  console.log(
    "Chain A connected:",
    apiA.runtimeVersion.specName.toString()
  );

  return apiA;
}

export function getChainA(): ApiPromise | null {
  return apiA;
}

export async function disconnectChainA() {
  if (apiA) {
    await apiA.disconnect();
    apiA = null;
  }
}

export async function getBalanceChainA(address: string): Promise<number> {
  const api = await connectChainA();

  const accountInfo: any = await api.query.system.account(address);

  const rawBalance = accountInfo.data.free.toString();

  return Number(rawBalance) / 1e12;
}

export async function getLockedAssets(address: string): Promise<string> {
  const api = await connectChainA();

  try {
    const locked = await api.query.bridge?.lockedAssets(address);

    if (!locked) return "0";

    return String(locked.toHuman());
  } catch {
    return "0";
  }
}