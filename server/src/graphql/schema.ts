import { makeExecutableSchema } from "@graphql-tools/schema";

import { baseResolvers } from "./modules/base/base.resolvers";
import { baseTypeDefs } from "./modules/base/base.typeDefs";
import { tokenResolvers } from "./modules/token/token.resolvers";
import { tokenTypeDefs } from "./modules/token/token.typeDefs";
import { userResolvers } from "./modules/user/user.resolvers";
import { userTypeDefs } from "./modules/user/user.typeDefs";

// Each feature module owns its typeDefs + resolvers; they are merged here into
// a single executable schema. Add a new module by dropping a folder in
// `modules/` and importing it in both arrays below.
export const schema = makeExecutableSchema({
  typeDefs: [baseTypeDefs, userTypeDefs, tokenTypeDefs],
  resolvers: [baseResolvers, userResolvers, tokenResolvers],
});
