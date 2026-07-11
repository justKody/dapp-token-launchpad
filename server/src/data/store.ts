// In-memory data store — a stand-in until a real database (Bun.sql / Postgres)
// is wired up. The `db` object is the single seam resolvers talk to, so swapping
// the implementation later does not touch the GraphQL layer.
import type { Token, User } from "../types";

const users = new Map<string, User>();
const tokens = new Map<string, Token>();

let userSeq = 0;
let tokenSeq = 0;

const uid = (n: number) => `u_${String(n).padStart(4, "0")}`;
const tid = (n: number) => `t_${String(n).padStart(4, "0")}`;

// Seed data so the API is usable on first run.
users.set("u_seed_1", {
  id: "u_seed_1",
  username: "satoshi",
  walletAddress: "0xSeed0000000000000000000000000000001DeAd",
  createdAt: "2026-01-01T00:00:00.000Z",
});

export const db = {
  users: {
    findAll: (): User[] => [...users.values()],
    findById: (id: string): User | null => users.get(id) ?? null,
    create: (input: { username: string; walletAddress: string }): User => {
      userSeq += 1;
      const user: User = {
        id: uid(userSeq),
        username: input.username,
        walletAddress: input.walletAddress,
        createdAt: new Date().toISOString(),
      };
      users.set(user.id, user);
      return user;
    },
  },
  tokens: {
    findAll: (): Token[] => [...tokens.values()],
    findById: (id: string): Token | null => tokens.get(id) ?? null,
    findByCreator: (creatorId: string): Token[] =>
      [...tokens.values()].filter((t) => t.creatorId === creatorId),
    create: (input: {
      symbol: string;
      name: string;
      mintAddress: string;
      decimals: number;
      creatorId: string;
    }): Token => {
      tokenSeq += 1;
      const token: Token = {
        id: tid(tokenSeq),
        symbol: input.symbol,
        name: input.name,
        mintAddress: input.mintAddress,
        decimals: input.decimals,
        creatorId: input.creatorId,
        createdAt: new Date().toISOString(),
      };
      tokens.set(token.id, token);
      return token;
    },
  },
};
