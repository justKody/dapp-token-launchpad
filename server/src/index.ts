import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import cors from "cors";
import express from "express";
import http from "http";

import { env } from "./config/env";
import { createContext, type GraphQLContext } from "./context";
import { schema } from "./graphql/schema";
import { notFoundHandler } from "./middleware/notFound";
import { logger } from "./utils/logger";

async function bootstrap(): Promise<void> {
  const app = express();
  const httpServer = http.createServer(app);

  const server = new ApolloServer<GraphQLContext>({
    schema,
    introspection: !env.isProduction,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
  });

  // Must start before mounting the Express middleware.
  await server.start();

  // Plain REST-ish convenience routes.
  app.get("/", (_req, res) => {
    res.json({ service: "solana-token-launchpad-server", graphql: "/graphql" });
  });
  app.get("/health", (_req, res) => res.json({ status: "ok" }));

  // GraphQL endpoint.
  app.use(
    "/graphql",
    cors<cors.CorsRequest>({ origin: env.corsOrigin }),
    express.json({ limit: "1mb" }),
    expressMiddleware<GraphQLContext>(server, { context: createContext }),
  );

  app.use(notFoundHandler);

  await new Promise<void>((resolve) => httpServer.listen({ port: env.port }, resolve));

  logger.info(`🚀 Server ready on http://localhost:${env.port}`);
  logger.info(`📭 GraphQL endpoint: http://localhost:${env.port}/graphql`);
  logger.info(`❤️  Health check:     http://localhost:${env.port}/health`);
}

bootstrap().catch((error: unknown) => {
  logger.error("Failed to start server:", error);
  process.exit(1);
});
