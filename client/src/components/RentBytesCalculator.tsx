import { useMemo, useState } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  ACCOUNT_STORAGE_OVERHEAD,
  formatLamports,
  formatSol,
  getRentExemptLamports,
  LAMPORTS_PER_BYTE_YEAR,
  RENT_EXEMPTION_YEARS,
} from "@/lib/solana-rent";

const PRESETS = [
  { label: "Empty account", bytes: 0 },
  { label: "SPL mint", bytes: 82 },
  { label: "Token account", bytes: 165 },
  { label: "1 KB metadata", bytes: 1024 },
] as const;

export default function RentBytesCalculator() {
  const [bytesInput, setBytesInput] = useState("165");

  const dataBytes = useMemo(() => {
    const parsed = Number(bytesInput);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return null;
    }
    return Math.floor(parsed);
  }, [bytesInput]);

  const lamports =
    dataBytes === null ? null : getRentExemptLamports(dataBytes);
  const totalBytes =
    dataBytes === null ? null : dataBytes + ACCOUNT_STORAGE_OVERHEAD;

  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>Rent calculator</CardTitle>
        <CardDescription>
          Estimate the SOL required for rent-exempt account storage on Solana.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="rent-bytes">Data size (bytes)</FieldLabel>
            <Input
              id="rent-bytes"
              type="number"
              min={0}
              step={1}
              inputMode="numeric"
              value={bytesInput}
              onChange={(event) => setBytesInput(event.target.value)}
              placeholder="e.g. 165"
            />
            <FieldDescription>
              Enter the on-chain data size in bytes. Account metadata adds{" "}
              {ACCOUNT_STORAGE_OVERHEAD} bytes automatically.
            </FieldDescription>
          </Field>
        </FieldGroup>

        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => setBytesInput(String(preset.bytes))}
              className="border-border bg-muted/50 hover:bg-muted rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
            >
              {preset.label} ({preset.bytes} B)
            </button>
          ))}
        </div>

        <div className="bg-muted/40 rounded-lg border p-4">
          {dataBytes === null || lamports === null || totalBytes === null ? (
            <p className="text-muted-foreground text-sm">
              Enter a valid non-negative byte count.
            </p>
          ) : (
            <dl className="grid gap-3 text-sm">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">Rent-exempt SOL</dt>
                <dd className="font-mono text-base font-semibold tabular-nums">
                  {formatSol(lamports)} SOL
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">Lamports</dt>
                <dd className="font-mono tabular-nums">{formatLamports(lamports)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-muted-foreground">Total account size</dt>
                <dd className="font-mono tabular-nums">{totalBytes} bytes</dd>
              </div>
            </dl>
          )}
        </div>

        <p className="text-muted-foreground text-xs leading-relaxed">
          Formula: (data bytes + {ACCOUNT_STORAGE_OVERHEAD}) ×{" "}
          {LAMPORTS_PER_BYTE_YEAR.toLocaleString()} lamports/byte/year ×{" "}
          {RENT_EXEMPTION_YEARS} years. This matches cluster rent-exemption
          defaults.
        </p>
      </CardContent>
    </Card>
  );
}
``