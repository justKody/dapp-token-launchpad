import type { GraphQLContext } from "../../../context";
import type { Token } from "../../../types";

export const tokenResolvers = {
  Token: {
    // Field resolver: resolve the related User from creatorId.
    creator: (parent: Token, _args: {}, ctx: GraphQLContext) => {
      const user = ctx.dataSources.db.users.findById(parent.creatorId);
      if (!user) throw new Error(`Creator ${parent.creatorId} not found`);
      return user;
    },
  },
  Query: {
    tokens: (_parent: unknown, _args: {}, ctx: GraphQLContext): Token[] =>
      ctx.dataSources.db.tokens.findAll(),
    token: (_parent: unknown, args: { id: string }, ctx: GraphQLContext): Token | null =>
      ctx.dataSources.db.tokens.findById(args.id),
  },
  Mutation: {
    createToken: (
      _parent: unknown,
      args: { symbol: string; name: string; mintAddress: string; decimals: number },
      ctx: GraphQLContext,
    ): Token => {
      if (!ctx.currentUser) {
        throw new Error("Not authenticated: send an `Authorization: Bearer <userId>` header.");
      }
      return ctx.dataSources.db.tokens.create({
        ...args,
        creatorId: ctx.currentUser.id,
      });
    },
  },
};
