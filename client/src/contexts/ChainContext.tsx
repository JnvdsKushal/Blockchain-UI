import { createContext, useContext, useState, ReactNode } from "react";

interface ChainContextType {
  chainAStatus: "connected" | "disconnected";
  chainBStatus: "connected" | "disconnected";
  accounts: { address: string }[];
  selectedAccount: { address: string };
  setSelectedAccount: (acc: { address: string }) => void;
  isWalletConnected: boolean;
  connectWallet: () => Promise<void>;
}

const ChainContext = createContext<ChainContextType | null>(null);

export function ChainProvider({ children }: { children: ReactNode }) {

  // 🔥 Fake connection (since backend is always running)
  const [chainAStatus] = useState<"connected" | "disconnected">("connected");
  const [chainBStatus] = useState<"connected" | "disconnected">("connected");

  // 🔥 Fake wallet (no polkadot extension needed)
const demoAccounts = [
  { address: "assets1" },
  { address: "assets2" },
  { address: "assets3" },
];

const [accounts] = useState(demoAccounts);

const [selectedAccount, setSelectedAccount] = useState(demoAccounts[0]);

  const connectWallet = async () => {
  alert("Wallet Connected ✅");
  setSelectedAccount(accounts[0]);
};

  return (
    <ChainContext.Provider
      value={{
        chainAStatus,
        chainBStatus,
        accounts,
        selectedAccount,
        setSelectedAccount,
        isWalletConnected: true,
        connectWallet,
      }}
    >
      {children}
    </ChainContext.Provider>
  );
}

export function useChain() {
  const ctx = useContext(ChainContext);
  if (!ctx) throw new Error("useChain must be used inside ChainProvider");
  return ctx;
}