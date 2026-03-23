import { ApiPromise, WsProvider } from "@polkadot/api";

let api: ApiPromise | null = null;

export async function getApi() {
  if (api) return api;

  const provider = new WsProvider("ws://127.0.0.1:9944");

  api = await ApiPromise.create({ provider });

  await api.isReady;

  console.log("Connected to Chain A");

  return api;
}