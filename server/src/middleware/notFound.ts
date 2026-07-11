import type { Request, Response } from "express";

// Catch-all for non-GraphQL routes.
export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "Not found" });
}
