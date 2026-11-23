import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../lib/httpError";
import { verifyAccessToken } from "../lib/jwt";

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.header("authorization");
  if (!header || !header.startsWith("Bearer ")) {
    next(new HttpError(401, "unauthenticated", "Missing bearer token."));
    return;
  }

  try {
    const payload = verifyAccessToken(header.slice("Bearer ".length));
    req.user = { id: payload.sub, email: payload.email, name: payload.name };
    next();
  } catch (error) {
    next(error);
  }
}
