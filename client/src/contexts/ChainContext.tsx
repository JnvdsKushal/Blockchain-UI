import { ApiPromise } from "@polkadot/api";
import { web3Accounts, web3Enable } from "@polkadot/extension-dapp";
import { InjectedAccountWithMeta } from "@polkadot/extension-inject/types";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { connectChainA } from "../api/chainA";
import { connectChainB } from "../api/chainB";
import { APP_NAME } from "../const";

interface ChainContextType {
  apiA: ApiPromise | null;
  apiB: ApiPromise | null;
  accounts: InjectedAccountWithMeta[];
  selectedAccount: InjectedAccountWithMeta | null;
  setSelectedAccount: (acc: InjectedAccountWithMeta) => void;
  chainAStatus: "connected" | "disconnected" | "syncing";
  chainBStatus: "connected" | "disconnected" | "syncing";
  connectWallet: () => Promise<void>;
  isWalletConnected: boolean;
}

const ChainContext = createContext<ChainContextType | null>(null);

export function ChainProvider({ children }: { children: ReactNode }) {
  const [apiA, setApiA] = useState<ApiPromise | null>(null);
  const [apiB, setApiB] = useState<ApiPromise | null>(null);
  const [accounts, setAccounts] = useState<InjectedAccountWithMeta[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<InjectedAccountWithMeta | null>(null);
  const [chainAStatus, setChainAStatus] = useState<"connected" | "disconnected" | "syncing">("disconnected");
  const [chainBStatus, setChainBStatus] = useState<"connected" | "disconnected" | "syncing">("disconnected");

  // Connect to both chains on mount
  useEffect(() => {
    async function init() {
      try {
        setChainAStatus("syncing");
        const a = await connectChainA();
        setApiA(a);
        setChainAStatus("connected");
      } catch (e) {
        console.error("Chain A failed:", e);
        setChainAStatus("disconnected");
      }

      try {
        setChainBStatus("syncing");
        const b = await connectChainB();
        setApiB(b);
        setChainBStatus("connected");
      } catch (e) {
        console.error("Chain B failed:", e);
        setChainBStatus("disconnected");
      }
    }

    init();
  }, []);

  const connectWallet = async () => {
    const extensions = await web3Enable(APP_NAME);
    if (extensions.length === 0) {
      alert("Polkadot.js extension not found. Please install it.");
      return;
    }
    const allAccounts = await web3Accounts();
    setAccounts(allAccounts);
    if (allAccounts.length > 0) setSelectedAccount(allAccounts[0]);
  };

  return (
    <ChainContext.Provider value={{
      apiA, apiB, accounts, selectedAccount, setSelectedAccount,
      chainAStatus, chainBStatus, connectWallet,
      isWalletConnected: accounts.length > 0,
    }}>
      {children}
    </ChainContext.Provider>
  );
}

export function useChain() {
  const ctx = useContext(ChainContext);
  if (!ctx) throw new Error("useChain must be used inside ChainProvider");
  return ctx;
}