/**
 * Helpers for building and validating off-chain token metadata JSON
 * (the format wallets/explorers fetch via the on-chain `uri` field),
 * and for encoding it as a self-contained data URI so no external
 * hosting is required on devnet.
 */

export type TokenOffchainMetadata = {
  name: string;
  symbol: string;
  description?: string;
  image?: string;
};

const PLACEHOLDER_METADATA: TokenOffchainMetadata = {
  name: "My Token",
  symbol: "MTK",
  description: "My awesome token",
  image:
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQek0OZVtYQsbFI1eHK0pPH_hLjIk8PT8rM8yZBeh93jQ&s=10",
};

export const PLACEHOLDER_METADATA_JSON = JSON.stringify(
  PLACEHOLDER_METADATA,
  null,
  2,
);

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Encode an arbitrary JSON-serializable object as a base64 data URI.
 * Used as the on-chain `uri` so the metadata is fully self-contained.
 */
export function encodeJsonDataUri(value: unknown): string {
  const json = JSON.stringify(value);
  if (typeof btoa === "function") {
    return `data:application/json;base64,${btoa(json)}`;
  }
  const bin = Buffer.from(json, "utf-8").toString("base64");
  return `data:application/json;base64,${bin}`;
}

/**
 * Build the on-chain `uri` for the Simple tab from form fields.
 * Drops empty optional fields so the encoded payload stays compact.
 */
export function buildSimpleMetadataUri(input: {
  name: string;
  symbol: string;
  description: string;
  image: string;
}): string {
  const payload: TokenOffchainMetadata = {
    name: input.name,
    symbol: input.symbol,
  };
  if (input.description.trim()) {
    payload.description = input.description.trim();
  }
  if (input.image.trim()) {
    payload.image = input.image.trim();
  }
  return encodeJsonDataUri(payload);
}

export type ParsedMetadata = {
  data: Record<string, unknown> | null;
  error: string | null;
};

/**
 * Parse the metadata textarea for the Complex tab.
 * Returns a flat { data, error } shape so callers don't have to rely
 * on discriminated-union narrowing.
 */
export function parseMetadataJson(raw: string): ParsedMetadata {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { data: null, error: "Metadata cannot be empty." };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    return {
      data: null,
      error: error instanceof Error ? error.message : "Invalid JSON.",
    };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { data: null, error: "Metadata must be a JSON object." };
  }
  return { data: parsed as Record<string, unknown>, error: null };
}

/**
 * Extract a string field from a parsed metadata object with validation.
 */
export function readStringField(
  data: Record<string, unknown>,
  field: string,
): string | null {
  const value = data[field];
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed || null;
}
