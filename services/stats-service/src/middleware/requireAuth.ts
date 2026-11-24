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
    const token = header.slice("Bearer ".length);
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub };
    req.accessToken = token;
    next();
  } catch (error) {
    next(error);
  }
}
