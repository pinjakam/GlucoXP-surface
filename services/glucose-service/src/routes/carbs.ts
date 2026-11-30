import { Router } from "express";
import { z } from "zod";
import { createCarbSchema, listQuerySchema, updateCarbSchema } from "../lib/carbSchemas";
import { HttpError } from "../lib/httpError";
import { requireAuth } from "../middleware/requireAuth";
import { createCarbEntry, deleteCarbEntry, listCarbEntries, updateCarbEntry } from "../services/carbService";

export const carbsRouter = Router();

carbsRouter.post("/carbs", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const body = createCarbSchema.parse(req.body);
    const entry = await createCarbEntry({
      userId: req.user.id,
      carbsGrams: body.carbsGrams,
      mealType: body.mealType,
      description: body.description,
      eatenAt: new Date(body.eatenAt),
    });
    res.status(201).json({ entry });
  } catch (error) {
    next(error);
  }
});

carbsRouter.get("/carbs", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const query = listQuerySchema.parse(req.query);
    const result = await listCarbEntries({
      userId: req.user.id,
      limit: query.limit,
      offset: query.offset,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

carbsRouter.put("/carbs/:id", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const id = z.uuid({ message: "Carb entry id must be a UUID." }).parse(req.params.id);
    const body = updateCarbSchema.parse(req.body);
    const entry = await updateCarbEntry(req.user.id, id, {
      carbsGrams: body.carbsGrams,
      mealType: body.mealType,
      description: body.description,
      eatenAt: body.eatenAt ? new Date(body.eatenAt) : undefined,
    });
    res.json({ entry });
  } catch (error) {
    next(error);
  }
});

carbsRouter.delete("/carbs/:id", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const id = z.uuid({ message: "Carb entry id must be a UUID." }).parse(req.params.id);
    await deleteCarbEntry(req.user.id, id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
