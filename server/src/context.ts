import type { Request } from "express";

import { db } from "./data/store";
import type { User } from "./types";

// Everything your resolvers need lives on this object. Add data sources,
// auth state, loaders, etc. here.
export interface GraphQLContext {
  dataSources: { db: typeof db };
  currentUser: User | null;
}

// Builds the per-request context. This is where you'd verify a Solana wallet
// signature / JWT and load the authenticated user.
export const createContext = async ({ req }: { req: Request }): Promise<GraphQLContext> => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : null;

  // PLACEHOLDER auth: the bearer value is treated as the user id.
  const currentUser = token ? db.users.findById(token) : null;

  return {
    dataSources: { db },
    currentUser,
  };
};
