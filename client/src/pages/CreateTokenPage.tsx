import { useCallback, useEffect, useMemo, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { ExternalLink, ImageOff, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  buildCreateToken2022Transaction,
  getToken2022MintTotalLen,
  type Token2022MetadataInput,
} from "@/lib/create-token-2022";
import { formatLamports, formatSol } from "@/lib/solana-rent";
import {
  buildSimpleMetadataUri,
  encodeJsonDataUri,
  isHttpUrl,
  parseMetadataJson,
  PLACEHOLDER_METADATA_JSON,
  readStringField,
} from "@/lib/token-metadata";
import { cn } from "@/lib/utils";
import { Keypair } from "@solana/web3.js";

const DEVNET_EXPLORER = "https://explorer.solana.com";
const DEFAULT_DECIMALS = 9;

type TabValue = "simple" | "complex";

type SimpleForm = {
  name: string;
  symbol: string;
  description: string;
  image: string;
};

type ComplexForm = {
  name: string;
  symbol: string;
  metadataJson: string;
};

const DEFAULT_SIMPLE_FORM: SimpleForm = {
  name: "",
  symbol: "",
  description: "",
  image: "",
};

const DEFAULT_COMPLEX_FORM: ComplexForm = {
  name: "",
  symbol: "",
  metadataJson: PLACEHOLDER_METADATA_JSON,
};

type CreatedToken = {
  mint: string;
  signature: string;
};

export default function CreateTokenPage() {
  const { connection } = useConnection();
  const { connected, publicKey, signTransaction } = useWallet();

  const [tab, setTab] = useState<TabValue>("simple");
  const [simpleForm, setSimpleForm] = useState<SimpleForm>(DEFAULT_SIMPLE_FORM);
  const [complexForm, setComplexForm] = useState<ComplexForm>(
    DEFAULT_COMPLEX_FORM,
  );
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createdToken, setCreatedToken] = useState<CreatedToken | null>(null);
  const [rentEstimate, setRentEstimate] = useState<{
    totalLen: number;
    lamports: number;
  } | null>(null);
  const [rentLoading, setRentLoading] = useState(false);

  const updateSimpleField = useCallback(
    <K extends keyof SimpleForm>(key: K, value: SimpleForm[K]) => {
      setSimpleForm((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  const updateComplexField = useCallback(
    <K extends keyof ComplexForm>(key: K, value: ComplexForm[K]) => {
      setComplexForm((current) => ({ ...current, [key]: value }));
    },
    [],
  );

  // Build the on-chain metadata input + URI for the active tab.
  // Returns null when the form is incomplete/invalid.
  const resolved = useMemo<{
    metadata: Token2022MetadataInput | null;
    error: string | null;
  }>(() => {
    if (tab === "simple") {
      const name = simpleForm.name.trim();
      const symbol = simpleForm.symbol.trim();
      if (!name) return { metadata: null, error: "Name is required." };
      if (!symbol) return { metadata: null, error: "Symbol is required." };
      const uri = buildSimpleMetadataUri({
        name,
        symbol,
        description: simpleForm.description,
        image: simpleForm.image,
      });
      return {
        metadata: { name, symbol, uri, decimals: DEFAULT_DECIMALS },
        error: null,
      };
    }

    const name = complexForm.name.trim();
    const symbol = complexForm.symbol.trim();
    if (!name) return { metadata: null, error: "Name is required." };
    if (!symbol) return { metadata: null, error: "Symbol is required." };

    const parsed = parseMetadataJson(complexForm.metadataJson);
    if (parsed.error || !parsed.data) {
      return { metadata: null, error: `Metadata JSON: ${parsed.error}` };
    }
    // Prefer the JSON object's name/symbol if present, otherwise fall back to
    // the explicit fields so users can keep the JSON minimal.
    const jsonName = readStringField(parsed.data, "name");
    const jsonSymbol = readStringField(parsed.data, "symbol");
    const finalName = jsonName ?? name;
    const finalSymbol = jsonSymbol ?? symbol;
    if (!finalName) return { metadata: null, error: "Name is required." };
    if (!finalSymbol) return { metadata: null, error: "Symbol is required." };

    const uri = encodeJsonDataUri(parsed.data);
    return {
      metadata: {
        name: finalName,
        symbol: finalSymbol,
        uri,
        decimals: DEFAULT_DECIMALS,
      },
      error: null,
    };
  }, [tab, simpleForm, complexForm]);

  const metadata = resolved.metadata;
  const formValid = metadata !== null;

  useEffect(() => {
    if (!connected || !publicKey || !metadata) {
      setRentEstimate(null);
      return;
    }

    let cancelled = false;
    setRentLoading(true);

    const previewMint = Keypair.generate().publicKey;
    const totalLen = getToken2022MintTotalLen(previewMint, publicKey, metadata);

    connection
      .getMinimumBalanceForRentExemption(totalLen)
      .then((lamports) => {
        if (!cancelled) {
          setRentEstimate({ totalLen, lamports });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRentEstimate(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRentLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [connected, connection, metadata, publicKey]);

  const handleCreate = async () => {
    if (!connected || !publicKey || !signTransaction || !metadata) {
      toast.error("Connect your wallet to create a token.");
      return;
    }

    setIsCreating(true);

    try {
      const { transaction, mintKeypair, lamports } =
        await buildCreateToken2022Transaction(
          connection,
          publicKey,
          publicKey,
          metadata,
        );

      transaction.partialSign(mintKeypair);

      const simulation = await connection.simulateTransaction(transaction);
      if (simulation.value.err) {
        throw new Error(
          `Simulation failed: ${JSON.stringify(simulation.value.err)}`,
        );
      }

      const signed = await signTransaction(transaction);
      const signature = await connection.sendRawTransaction(signed.serialize(), {
        skipPreflight: false,
        preflightCommitment: "confirmed",
      });

      const { blockhash, lastValidBlockHeight } =
        await connection.getLatestBlockhash();
      await connection.confirmTransaction(
        { signature, blockhash, lastValidBlockHeight },
        "confirmed",
      );

      setCreatedToken({
        mint: mintKeypair.publicKey.toBase58(),
        signature,
      });
      setConfirmOpen(false);
      toast.success("Token created on devnet.", {
        description: `Mint: ${mintKeypair.publicKey.toBase58()}`,
      });

      if (simulation.value.unitsConsumed) {
        console.info(
          `Compute units: ${simulation.value.unitsConsumed}, rent: ${formatSol(lamports)} SOL`,
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to create token.";
      toast.error(message);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-4xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Create Token</h1>
          <Badge variant="secondary">Token-2022</Badge>
        </div>
        <p className="text-muted-foreground max-w-2xl text-base leading-relaxed">
          Launch an SPL Token-2022 mint with on-chain metadata. Your wallet pays
          rent for the mint account and signs as mint authority.
        </p>
      </div>

      {!connected ? (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Connect wallet</CardTitle>
            <CardDescription>
              Connect a devnet wallet to configure and deploy your token mint.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WalletMultiButton />
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <Card>
            <CardHeader>
              <CardTitle>Token details</CardTitle>
              <CardDescription>
                Pick a mode: a quick form or full metadata JSON. Either way,
                metadata is stored on the mint via the Token-2022 metadata
                extension.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as TabValue)}
                className="gap-4"
              >
                <TabsList className="w-full">
                  <TabsTrigger value="simple">Simple</TabsTrigger>
                  <TabsTrigger value="complex">Complex</TabsTrigger>
                </TabsList>

                <TabsContent value="simple">
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="token-name">Name</FieldLabel>
                      <Input
                        id="token-name"
                        value={simpleForm.name}
                        onChange={(event) =>
                          updateSimpleField("name", event.target.value)
                        }
                        placeholder="My Token"
                        maxLength={32}
                      />
                      <FieldDescription>
                        Display name shown in wallets and explorers.
                      </FieldDescription>
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="token-symbol">Symbol</FieldLabel>
                      <Input
                        id="token-symbol"
                        value={simpleForm.symbol}
                        onChange={(event) =>
                          updateSimpleField(
                            "symbol",
                            event.target.value.toUpperCase(),
                          )
                        }
                        placeholder="MTK"
                        maxLength={10}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="token-description">
                        Description
                      </FieldLabel>
                      <Textarea
                        id="token-description"
                        value={simpleForm.description}
                        onChange={(event) =>
                          updateSimpleField("description", event.target.value)
                        }
                        placeholder="My awesome token"
                        rows={3}
                      />
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="token-image">Image URL</FieldLabel>
                      <Input
                        id="token-image"
                        type="url"
                        inputMode="url"
                        value={simpleForm.image}
                        onChange={(event) =>
                          updateSimpleField("image", event.target.value)
                        }
                        placeholder="https://…"
                      />
                      <FieldDescription>
                        Square (1:1) images render best in wallets and
                        explorers.
                      </FieldDescription>
                    </Field>

                    <ImagePreview src={simpleForm.image} />
                  </FieldGroup>
                </TabsContent>

                <TabsContent value="complex">
                  <FieldGroup>
                    <Field>
                      <FieldLabel htmlFor="token-name-complex">Name</FieldLabel>
                      <Input
                        id="token-name-complex"
                        value={complexForm.name}
                        onChange={(event) =>
                          updateComplexField("name", event.target.value)
                        }
                        placeholder="My Token"
                        maxLength={32}
                      />
                      <FieldDescription>
                        Used when the metadata JSON omits{" "}
                        <code className="font-mono">name</code>.
                      </FieldDescription>
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="token-symbol-complex">
                        Symbol
                      </FieldLabel>
                      <Input
                        id="token-symbol-complex"
                        value={complexForm.symbol}
                        onChange={(event) =>
                          updateComplexField(
                            "symbol",
                            event.target.value.toUpperCase(),
                          )
                        }
                        placeholder="MTK"
                        maxLength={10}
                      />
                      <FieldDescription>
                        Used when the metadata JSON omits{" "}
                        <code className="font-mono">symbol</code>.
                      </FieldDescription>
                    </Field>

                    <Field>
                      <FieldLabel htmlFor="token-metadata">
                        Metadata JSON
                      </FieldLabel>
                      <Textarea
                        id="token-metadata"
                        value={complexForm.metadataJson}
                        onChange={(event) =>
                          updateComplexField(
                            "metadataJson",
                            event.target.value,
                          )
                        }
                        placeholder={PLACEHOLDER_METADATA_JSON}
                        rows={10}
                        className="font-mono text-xs"
                        spellCheck={false}
                      />
                      <FieldDescription>
                        Full off-chain metadata. Encoded and stored on-chain as
                        the token <code className="font-mono">uri</code>.
                      </FieldDescription>
                      {resolved.error && tab === "complex" ? (
                        <FieldError>{resolved.error}</FieldError>
                      ) : null}
                    </Field>
                  </FieldGroup>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Cost estimate</CardTitle>
                <CardDescription>Devnet rent-exempt minimum</CardDescription>
              </CardHeader>
              <CardContent>
                {rentLoading ? (
                  <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Loader2 className="size-4 animate-spin" />
                    Calculating rent…
                  </div>
                ) : rentEstimate && formValid ? (
                  <dl className="grid gap-3 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Rent-exempt SOL</dt>
                      <dd className="font-mono text-base font-semibold tabular-nums">
                        {formatSol(rentEstimate.lamports)} SOL
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Lamports</dt>
                      <dd className="font-mono tabular-nums">
                        {formatLamports(rentEstimate.lamports)}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Total mint size</dt>
                      <dd className="font-mono tabular-nums">
                        {rentEstimate.totalLen} bytes
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    Fill in the form to see the rent estimate.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Transaction</CardTitle>
                <CardDescription>
                  Creates mint account, initializes mint, metadata pointer, and
                  on-chain metadata in one transaction.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <ul className="text-muted-foreground list-inside list-disc space-y-1 text-sm">
                  <li>SystemProgram.createAccount</li>
                  <li>Initialize metadata pointer → mint</li>
                  <li>Initialize mint (Token-2022)</li>
                  <li>Initialize token metadata</li>
                </ul>
                <Button
                  className="w-full"
                  disabled={!formValid || isCreating}
                  onClick={() => setConfirmOpen(true)}
                >
                  Review &amp; create token
                </Button>
              </CardContent>
            </Card>

            {createdToken && (
              <Card className="border-primary/30">
                <CardHeader>
                  <CardTitle>Token created</CardTitle>
                  <CardDescription>Your mint is live on devnet.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-3 text-sm">
                  <div>
                    <p className="text-muted-foreground mb-1">Mint address</p>
                    <p className="font-mono text-xs break-all">
                      {createdToken.mint}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <a
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                      href={`${DEVNET_EXPLORER}/address/${createdToken.mint}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View mint
                      <ExternalLink />
                    </a>
                    <a
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                      href={`${DEVNET_EXPLORER}/tx/${createdToken.signature}?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      View transaction
                      <ExternalLink />
                    </a>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm token creation</DialogTitle>
            <DialogDescription>
              Review the details below. Your wallet will sign and pay rent on
              devnet.
            </DialogDescription>
          </DialogHeader>

          {metadata && (
            <dl className="grid gap-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Network</dt>
                <dd className="font-medium">Devnet</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Name</dt>
                <dd className="font-medium">{metadata.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Symbol</dt>
                <dd className="font-medium">{metadata.symbol}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Decimals</dt>
                <dd className="font-medium">{metadata.decimals}</dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-muted-foreground">Metadata URI</dt>
                <dd className="font-mono text-xs break-all">{metadata.uri}</dd>
              </div>
              {rentEstimate ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Rent</dt>
                  <dd className="font-mono font-medium">
                    {formatSol(rentEstimate.lamports)} SOL
                  </dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Mint authority</dt>
                <dd className="font-mono text-xs break-all">
                  {publicKey?.toBase58()}
                </dd>
              </div>
            </dl>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={isCreating}>
              {isCreating ? (
                <>
                  <Loader2 className="animate-spin" />
                  Creating…
                </>
              ) : (
                "Sign & create"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

/**
 * 1:1 image preview. Renders an empty state until a valid http(s) URL is
 * entered, and an error state if the image fails to load. Always forces
 * square aspect via AspectRatio semantics (aspect-square + object-cover).
 */
function ImagePreview({ src }: { src: string }) {
  const trimmed = src.trim();
  const url = useMemo(() => (isHttpUrl(trimmed) ? trimmed : null), [trimmed]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url) {
    return (
      <div className="border-muted-foreground/20 bg-muted/30 flex aspect-square w-full max-w-56 items-center justify-center overflow-hidden rounded-xl border border-dashed">
        <div className="text-muted-foreground flex flex-col items-center gap-1.5 text-xs">
          <ImageOff className="size-5" />
          <span>Image preview (1:1)</span>
        </div>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="border-destructive/30 bg-destructive/5 flex aspect-square w-full max-w-56 flex-col items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-dashed text-center text-xs">
        <ImageOff className="text-destructive size-5" />
        <span className="text-destructive">Couldn&apos;t load image.</span>
        <span className="text-muted-foreground text-[11px]">
          Check the URL is publicly accessible.
        </span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-muted/30 relative aspect-square w-full max-w-56 overflow-hidden rounded-xl border",
      )}
    >
      <img
        src={url}
        alt="Token image preview"
        className="absolute inset-0 size-full object-cover"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
