import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/httpError";
import { requireAuth } from "../middleware/requireAuth";
import { createReading, deleteReading, listReadings } from "../services/readingService";

export const readingsRouter = Router();

const createSchema = z.object({
  value: z.number().positive("Glucose value must be greater than 0."),
  unit: z.enum(["mmol_l", "mg_dl"], { message: "Unit must be mmol_l or mg_dl." }),
  measuredAt: z.iso.datetime({ message: "measuredAt must be an ISO-8601 timestamp." }),
  note: z.string().trim().max(280).optional(),
});

const listQuerySchema = z.object({
  from: z.iso.datetime().optional(),
  to: z.iso.datetime().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

readingsRouter.post("/readings", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const body = createSchema.parse(req.body);
    const reading = await createReading({
      userId: req.user.id,
      value: body.value,
      unit: body.unit,
      measuredAt: new Date(body.measuredAt),
      note: body.note,
    });
    res.status(201).json({ reading });
  } catch (error) {
    next(error);
  }
});

readingsRouter.get("/readings", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const query = listQuerySchema.parse(req.query);
    const result = await listReadings({
      userId: req.user.id,
      from: query.from ? new Date(query.from) : undefined,
      to: query.to ? new Date(query.to) : undefined,
      limit: query.limit,
      offset: query.offset,
    });
    res.json(result);
  } catch (error) {
    next(error);
  }
});

readingsRouter.delete("/readings/:id", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const id = z.uuid({ message: "Reading id must be a UUID." }).parse(req.params.id);
    await deleteReading(req.user.id, id);
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
