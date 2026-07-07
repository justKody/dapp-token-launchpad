import { NavLink, Outlet } from "react-router";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import SolanaWalletProvider from "../provider/SolanaWalletProvider";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "text-foreground" : "text-muted-foreground hover:text-foreground";

function AppLayoutContent() {
  const { connected } = useWallet();

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-border flex items-center justify-between gap-4 border-b px-4 py-3 sm:px-6">
        <NavLink to="/" className="text-lg font-semibold tracking-tight">
          Solana Token Launchpad
        </NavLink>
        <nav className="flex flex-wrap items-center gap-4 text-sm font-medium">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/create" className={navLinkClass}>
            Create Token
          </NavLink>
          {connected && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          <WalletMultiButton />
        </nav>
      </header>
      <main className="flex flex-1 flex-col px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}

export default function AppLayout() {
  return (
    <SolanaWalletProvider>
      <AppLayoutContent />
    </SolanaWalletProvider>
  );
}
