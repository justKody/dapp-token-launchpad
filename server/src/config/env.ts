// Centralised, typed access to environment variables.
// Bun loads .env automatically — no dotenv required.
export const env = {
  port: Number(process.env.PORT ?? 4000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
  isProduction: (process.env.NODE_ENV ?? "development") === "production",
} as const;
