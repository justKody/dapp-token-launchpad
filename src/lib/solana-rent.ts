import { LAMPORTS_PER_SOL } from "@solana/web3.js";

/** Account metadata overhead included in rent calculations. */
export const ACCOUNT_STORAGE_OVERHEAD = 128;

/** Lamports charged per byte per year (cluster default). */
export const LAMPORTS_PER_BYTE_YEAR = 3480;

/** Years of rent required for exemption (cluster default). */
export const RENT_EXEMPTION_YEARS = 2;

export function getRentExemptLamports(dataBytes: number): number {
  if (!Number.isFinite(dataBytes) || dataBytes < 0) {
    return 0;
  }

  const bytes = Math.floor(dataBytes) + ACCOUNT_STORAGE_OVERHEAD;
  return bytes * LAMPORTS_PER_BYTE_YEAR * RENT_EXEMPTION_YEARS;
}

export function lamportsToSol(lamports: number): number {
  return lamports / LAMPORTS_PER_SOL;
}

export function formatSol(lamports: number, maxDecimals = 9): string {
  return lamportsToSol(lamports).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function formatLamports(lamports: number): string {
  return lamports.toLocaleString();
}
  