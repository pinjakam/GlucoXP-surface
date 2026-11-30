import { Router } from "express";
import { insulinSettingsSchema } from "../lib/carbSchemas";
import { HttpError } from "../lib/httpError";
import { requireAuth } from "../middleware/requireAuth";
import {
  deleteInsulinSettings,
  getInsulinSettings,
  saveInsulinSettings,
} from "../services/insulinSettingsService";

export const insulinSettingsRouter = Router();

insulinSettingsRouter.get("/insulin-settings", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const settings = await getInsulinSettings(req.user.id);
    res.json({ settings });
  } catch (error) {
    next(error);
  }
});

insulinSettingsRouter.put("/insulin-settings", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const body = insulinSettingsSchema.parse(req.body);
    const settings = await saveInsulinSettings(req.user.id, body);
    res.json({ settings });
  } catch (error) {
    next(error);
  }
});

insulinSettingsRouter.delete("/insulin-settings", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    await deleteInsulinSettings(req.user.id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
