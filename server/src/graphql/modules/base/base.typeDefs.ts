// Root types that feature modules extend. GraphQL requires `Query`/`Mutation`
// to be defined before they can be extended, so we declare them here.
export const baseTypeDefs = /* GraphQL */ `
  "Root query type — extended by feature modules."
  type Query {
    "Liveness probe."
    health: String!
  }

  "Root mutation type — extended by feature modules."
  type Mutation {
    _empty: String
  }
`;
