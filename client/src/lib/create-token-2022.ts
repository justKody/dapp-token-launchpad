import {
  ExtensionType,
  TOKEN_2022_PROGRAM_ID,
  createInitializeInstruction,
  createInitializeMetadataPointerInstruction,
  createInitializeMint2Instruction,
  getMintLen,
} from "@solana/spl-token";
import { pack } from "@solana/spl-token-metadata";
import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  type TransactionInstruction,
} from "@solana/web3.js";

export type Token2022MetadataInput = {
  name: string;
  symbol: string;
  uri: string;
  decimals: number;
};

export function getToken2022MetadataPackedLen(
  mint: PublicKey,
  authority: PublicKey,
  metadata: Token2022MetadataInput,
): number {
  return pack({
    updateAuthority: authority,
    mint,
    name: metadata.name,
    symbol: metadata.symbol,
    uri: metadata.uri,
    additionalMetadata: [],
  }).length;
}

/** Space for createAccount — metadata pointer only. TokenMetadata reallocates later. */
export function getToken2022MintAccountSpace(): number {
  return getMintLen([ExtensionType.MetadataPointer]);
}

/** Total mint size after metadata init, used for rent calculation. */
export function getToken2022MintTotalLen(
  mint: PublicKey,
  authority: PublicKey,
  metadata: Token2022MetadataInput,
): number {
  const metadataLen = getToken2022MetadataPackedLen(mint, authority, metadata);
  return getMintLen([ExtensionType.MetadataPointer], {
    [ExtensionType.TokenMetadata]: metadataLen,
  });
}

export async function getToken2022MintRent(
  connection: Connection,
  mint: PublicKey,
  authority: PublicKey,
  metadata: Token2022MetadataInput,
): Promise<{ accountSpace: number; totalLen: number; lamports: number }> {
  const accountSpace = getToken2022MintAccountSpace();
  const totalLen = getToken2022MintTotalLen(mint, authority, metadata);
  const lamports = await connection.getMinimumBalanceForRentExemption(totalLen);
  return { accountSpace, totalLen, lamports };
}

export function buildCreateToken2022Instructions(params: {
  payer: PublicKey;
  mint: PublicKey;
  authority: PublicKey;
  lamports: number;
  accountSpace: number;
  metadata: Token2022MetadataInput;
}): TransactionInstruction[] {
  const { payer, mint, authority, lamports, accountSpace, metadata } = params;

  return [
    SystemProgram.createAccount({
      fromPubkey: payer,
      newAccountPubkey: mint,
      space: accountSpace,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID,
    }),
    createInitializeMetadataPointerInstruction(
      mint,
      authority,
      mint,
      TOKEN_2022_PROGRAM_ID,
    ),
    createInitializeMint2Instruction(
      mint,
      metadata.decimals,
      authority,
      null,
      TOKEN_2022_PROGRAM_ID,
    ),
    createInitializeInstruction({
      programId: TOKEN_2022_PROGRAM_ID,
      metadata: mint,
      updateAuthority: authority,
      mint,
      mintAuthority: authority,
      name: metadata.name,
      symbol: metadata.symbol,
      uri: metadata.uri,
    }),
  ];
}

export async function buildCreateToken2022Transaction(
  connection: Connection,
  payer: PublicKey,
  authority: PublicKey,
  metadata: Token2022MetadataInput,
  mintKeypair: Keypair = Keypair.generate(),
): Promise<{
  transaction: Transaction;
  mintKeypair: Keypair;
  accountSpace: number;
  totalLen: number;
  lamports: number;
}> {
  const { accountSpace, totalLen, lamports } = await getToken2022MintRent(
    connection,
    mintKeypair.publicKey,
    authority,
    metadata,
  );

  const instructions = buildCreateToken2022Instructions({
    payer,
    mint: mintKeypair.publicKey,
    authority,
    lamports,
    accountSpace,
    metadata,
  });

  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash();

  const transaction = new Transaction({
    feePayer: payer,
    blockhash,
    lastValidBlockHeight,
  }).add(...instructions);

  return { transaction, mintKeypair, accountSpace, totalLen, lamports };
}
