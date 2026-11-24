import { Router } from "express";
import { pingGlucoseService } from "../clients/glucoseClient";

export const healthRouter = Router();

healthRouter.get("/health", async (_req, res) => {
  const glucose = await pingGlucoseService();
  res.status(glucose ? 200 : 503).json({
    status: glucose ? "ok" : "degraded",
    service: "stats-service",
    glucose: glucose ? "up" : "down",
  });
});
