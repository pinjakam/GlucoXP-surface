import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/httpError";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }

  console.error(err);
  res.status(500).json({
    error: { code: "internal_error", message: "Something went wrong." },
  });
}
