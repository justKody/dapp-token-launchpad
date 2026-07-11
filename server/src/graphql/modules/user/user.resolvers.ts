import type { GraphQLContext } from "../../../context";
import type { User } from "../../../types";

export const userResolvers = {
  Query: {
    users: (_parent: unknown, _args: {}, ctx: GraphQLContext): User[] =>
      ctx.dataSources.db.users.findAll(),
    user: (_parent: unknown, args: { id: string }, ctx: GraphQLContext): User | null =>
      ctx.dataSources.db.users.findById(args.id),
    me: (_parent: unknown, _args: {}, ctx: GraphQLContext): User | null => ctx.currentUser,
  },
  Mutation: {
    createUser: (
      _parent: unknown,
      args: { username: string; walletAddress: string },
      ctx: GraphQLContext,
    ): User => ctx.dataSources.db.users.create(args),
  },
};
