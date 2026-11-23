import jwt from "jsonwebtoken";
import { config } from "../config";
import { HttpError } from "./httpError";

export type AccessTokenPayload = {
  sub: string;
  email: string;
  name: string;
};

export function signAccessToken(user: { id: string; email: string; displayName: string }): string {
  return jwt.sign(
    { email: user.email, name: user.displayName },
    config.jwtSecret,
    {
      subject: user.id,
      expiresIn: config.jwtExpiresIn as jwt.SignOptions["expiresIn"],
    },
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    if (typeof decoded !== "object" || decoded === null) {
      throw new HttpError(401, "invalid_token", "Invalid access token.");
    }

    const sub = decoded.sub;
    const email = "email" in decoded ? decoded.email : undefined;
    const name = "name" in decoded ? decoded.name : undefined;

    if (typeof sub !== "string" || typeof email !== "string" || typeof name !== "string") {
      throw new HttpError(401, "invalid_token", "Invalid access token.");
    }

    return { sub, email, name };
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }
    throw new HttpError(401, "invalid_token", "Invalid or expired access token.");
  }
}
