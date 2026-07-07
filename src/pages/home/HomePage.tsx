import RentBytesCalculator from "@/components/RentBytesCalculator";

export default function HomePage() {
  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">
          Solana Token Launchpad
        </h1>
        <p className="text-muted-foreground max-w-2xl text-base leading-relaxed">
          Launch your own SPL Token using Solana Token Program 2022 with managed
          cloud metadata. Connect your wallet and create production-ready tokens
          in minutes.
        </p>
      </div>

      <RentBytesCalculator />
    </section>
  );
}
