# server

Express + Apollo GraphQL backend for the Solana Token Launchpad.
GraphQL is served instead of REST — the single endpoint is `/graphql`.

> Note: the project's `CLAUDE.md` convention prefers `Bun.serve()` over Express.
> This service deliberately uses **Express + Apollo Server** per the explicit
> request. To switch to a Bun-native server instead, see the bottom of this file.

## Stack

- **Runtime:** Bun (TypeScript)
- **HTTP:** Express 4
- **GraphQL:** Apollo Server 4 (`@apollo/server/express4`) + `@graphql-tools/schema`
- **Data:** in-memory store (swap for a real DB in `src/data/store.ts`)

## Getting started

```bash
bun install
bun run dev      # hot-reloading dev server
# or
bun run start    # no reload
```

- GraphQL endpoint: http://localhost:4000/graphql (open in a browser for Apollo Sandbox)
- Health check: http://localhost:4000/health

## Try it

```bash
# Query
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' \
  -d '{"query":"{ health users { id username walletAddress } }"}'

# Mutation (authenticated — the Bearer value is treated as a user id)
curl -s -X POST http://localhost:4000/graphql \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer u_seed_1' \
  -d '{"query":"mutation { createToken(symbol:\"SOLX\", name:\"SolX\", mintAddress:\"Mint123\") { id symbol creator { username } } }"}'
```

## Folder structure

```
src/
├── index.ts                # App bootstrap: Express + Apollo server
├── config/
│   └── env.ts              # Typed env vars (Bun loads .env)
├── context.ts              # Per-request GraphQL context (auth, data sources)
├── types.ts                # Shared domain types
├── data/
│   └── store.ts            # In-memory DB (replace with real DB here)
├── graphql/
│   ├── schema.ts           # Merges all module typeDefs + resolvers
│   └── modules/
│       ├── base/           # Root Query/Mutation + health
│       ├── user/           # User type, queries, mutations
│       └── token/          # Token type, queries, mutations
├── middleware/
│   └── notFound.ts         # 404 fallback for non-GraphQL routes
└── utils/
    └── logger.ts           # Simple logger
```

### Adding a new GraphQL feature

1. Create `src/graphql/modules/<feature>/<feature>.typeDefs.ts` and `…resolvers.ts`
   (use `extend type Query` / `extend type Mutation`).
2. Import both into `src/graphql/schema.ts` and add to the `typeDefs`/`resolvers` arrays.

## Scripts

| Script            | Purpose                          |
| ----------------- | -------------------------------- |
| `bun run dev`     | Start with hot reload            |
| `bun run start`   | Start without reload             |
| `bun run typecheck` | Type-check with `tsc --noEmit` |

## Switching to Bun.serve()

To follow the `CLAUDE.md` convention instead, replace Express with
`graphql-yoga` on `Bun.serve()` and delete the `express`/`@apollo/server` deps.
