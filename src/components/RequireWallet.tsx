import { type ReactNode } from "react";
import { Navigate } from "react-router";
import { useWallet } from "@solana/wallet-adapter-react";

type RequireWalletProps = {
  children: ReactNode;
};

export default function RequireWallet({ children }: RequireWalletProps) {
  const { connected } = useWallet();

  if (!connected) {
    return <Navigate to="/" replace />;
  }

  return children;
}
