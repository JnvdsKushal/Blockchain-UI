import { ApiPromise, WsProvider, Keyring } from "@polkadot/api";
import { ISubmittableResult } from "@polkadot/types/types";
import { CHAIN_B_WS } from "../const";

let apiB: ApiPromise | null = null;

export async function connectChainB(): Promise<ApiPromise> {
  if (apiB && apiB.isConnected) return apiB;

  const provider = new WsProvider(CHAIN_B_WS);
  apiB = await ApiPromise.create({ provider });

  await apiB.isReady;

  console.log(
    "Chain B connected:",
    apiB.runtimeVersion.specName.toString()
  );

  return apiB;
}

export function getChainB(): ApiPromise | null {
  return apiB;
}

export async function disconnectChainB() {
  if (apiB) {
    await apiB.disconnect();
    apiB = null;
  }
}

export async function getBalanceChainB(address: string): Promise<string> {
  const api = await connectChainB();

  const accountInfo: any = await api.query.system.account(address);

  return String(accountInfo.data.free.toHuman());
}

export async function getMintedAssets(address: string): Promise<string> {
  const api = await connectChainB();

  try {
    const minted: any = await api.query.bridge?.mintedAssets(address);

    if (!minted) return "0";

    return String(minted.toHuman());
  } catch {
    return "0";
  }
}

export async function mintOnChainB(
  recipientAddress: string,
  amount: bigint
): Promise<string> {

  const api = await connectChainB();

  const keyring = new Keyring({ type: "sr25519" });
  const alice = keyring.addFromUri("//Alice");

  return new Promise((resolve, reject) => {

    api.tx.balances
      .transferKeepAlive(recipientAddress, amount)
      .signAndSend(alice, (result: ISubmittableResult) => {

        const { status, dispatchError } = result;

        if (dispatchError) {

          if (dispatchError.isModule) {

            const decoded = api.registry.findMetaError(
              dispatchError.asModule
            );

            reject(new Error(`${decoded.section}.${decoded.name}`));

          } else {

            reject(new Error(dispatchError.toString()));

          }

          return;

        }

        if (status.isFinalized) {

          console.log("Mint finalized on Chain B");

          resolve(status.asFinalized.toString());

        }

      });

  });

}