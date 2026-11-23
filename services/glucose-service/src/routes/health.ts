import { Router } from "express";
import { pingDatabase } from "../db";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const db = await pingDatabase();
  res.status(db ? 200 : 503).json({
    status: db ? "ok" : "degraded",
    service: "glucose-service",
    db: db ? "up" : "down",
  });
});
