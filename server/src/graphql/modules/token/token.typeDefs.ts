export const tokenTypeDefs = /* GraphQL */ `
  type Token {
    id: ID!
    symbol: String!
    name: String!
    mintAddress: String!
    decimals: Int!
    creator: User!
    createdAt: String!
  }

  extend type Query {
    "List all launched tokens."
    tokens: [Token!]!
    "Find a token by id."
    token(id: ID!): Token
  }

  extend type Mutation {
    "Launch a new token. Requires authentication."
    createToken(
      symbol: String!
      name: String!
      mintAddress: String!
      decimals: Int = 9
    ): Token!
  }
`;
