import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { HttpError } from "../lib/httpError";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  if (err instanceof SyntaxError) {
    res.status(400).json({ error: { code: "invalid_json", message: "Request body must be valid JSON." } });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: "validation_error",
        message: err.issues[0]?.message ?? "Invalid request.",
      },
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { code: "internal_error", message: "Something went wrong." },
  });
}
