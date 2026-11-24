import { Router } from "express";
import { listAllReadings } from "../clients/glucoseClient";
import { HttpError } from "../lib/httpError";
import { requireAuth } from "../middleware/requireAuth";
import { streakDays, summarize } from "../services/statsService";

export const statsRouter = Router();

statsRouter.get("/summary", requireAuth, async (req, res, next) => {
  try {
    if (!req.accessToken) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const readings = await listAllReadings(req.accessToken);
    res.json(summarize(readings));
  } catch (error) {
    next(error);
  }
});

statsRouter.get("/streak", requireAuth, async (req, res, next) => {
  try {
    if (!req.accessToken) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const readings = await listAllReadings(req.accessToken);
    res.json(streakDays(readings));
  } catch (error) {
    next(error);
  }
});
