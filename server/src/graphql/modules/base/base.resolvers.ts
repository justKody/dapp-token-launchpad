import type { GraphQLContext } from "../../../context";

export const baseResolvers = {
  Query: {
    health: (): string => "ok",
  },
};
