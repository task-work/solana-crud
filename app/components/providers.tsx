"use client";

import { SolanaProvider } from "@solana/react-hooks";
import { PropsWithChildren } from "react";

import { autoDiscover, createClient } from "@solana/client";
import { SOLANA_HTTPS, SOLANA_WSS } from "../config";

const client = createClient({
  endpoint: SOLANA_HTTPS,
  websocketEndpoint: SOLANA_WSS,
  walletConnectors: autoDiscover(),
});

export function Providers({ children }: PropsWithChildren) {
  return <SolanaProvider client={client}>{children}</SolanaProvider>;
}
