export const userTypeDefs = /* GraphQL */ `
  type User {
    id: ID!
    username: String!
    walletAddress: String!
    createdAt: String!
  }

  extend type Query {
    "List all users."
    users: [User!]!
    "Find a user by id."
    user(id: ID!): User
    "The currently authenticated user."
    me: User
  }

  extend type Mutation {
    "Register a new user."
    createUser(username: String!, walletAddress: String!): User!
  }
`;
