import { web3Enable, web3Accounts } from "@polkadot/extension-dapp";

export async function connectWallet() {

  await web3Enable("CrossChain Bridge");

  const accounts = await web3Accounts();

  return accounts;

}