import jwt from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "./httpError";

export type AccessTokenPayload = {
  sub: string;
};

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (typeof decoded !== "object" || decoded === null || typeof decoded.sub !== "string") {
      throw new HttpError(401, "invalid_token", "Invalid access token.");
    }
    return { sub: decoded.sub };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw new HttpError(401, "invalid_token", "Invalid or expired access token.");
  }
}
