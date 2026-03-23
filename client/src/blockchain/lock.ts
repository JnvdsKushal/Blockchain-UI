import { getApi } from "./connect";

export async function lockAsset(account: any, amount: number) {

  const api = await getApi();

  const tx = api.tx.lock.lockAsset(amount);

  await tx.signAndSend(account.address, (result: any) => {

    console.log("Transaction status:", result.status.toString());

  });

}