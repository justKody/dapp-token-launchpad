// Shared domain types (mirror your GraphQL schema).
// Swap these for your ORM/Prisma models once a real DB is wired up.

export interface User {
  id: string;
  username: string;
  walletAddress: string;
  createdAt: string;
}

export interface Token {
  id: string;
  symbol: string;
  name: string;
  mintAddress: string;
  decimals: number;
  creatorId: string;
  createdAt: string;
}
