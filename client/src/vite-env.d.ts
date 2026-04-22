/// <reference types="vite/client" />

// Augment ImportMetaEnv with your custom VITE_ variables so TypeScript
// knows about them and import.meta.env.VITE_* stops throwing errors.
interface ImportMetaEnv {
  readonly VITE_CHAIN_A_WS: string;
  readonly VITE_CHAIN_B_WS: string;
  readonly VITE_RELAYER_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}