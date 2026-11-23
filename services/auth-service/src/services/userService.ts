import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { HttpError } from "../lib/httpError";
import { signAccessToken } from "../lib/jwt";
import { hashPassword, verifyPassword } from "../lib/password";
import { config } from "../config";

export type PublicUser = {
  id: string;
  email: string;
  displayName: string;
  createdAt?: string;
};

export type AuthResponse = {
  accessToken: string;
  expiresIn: string;
  user: PublicUser;
};

function toPublicUser(user: { id: string; email: string; displayName: string; createdAt?: Date }): PublicUser {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    ...(user.createdAt ? { createdAt: user.createdAt.toISOString() } : {}),
  };
}

function authPayload(user: { id: string; email: string; displayName: string }): AuthResponse {
  return {
    accessToken: signAccessToken(user),
    expiresIn: config.jwtExpiresIn,
    user: toPublicUser(user),
  };
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();
  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: { email, displayName, passwordHash },
    });
    return authPayload(user);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new HttpError(409, "email_taken", "An account with that email already exists.");
    }
    throw error;
  }
}

export async function loginUser(input: { email: string; password: string }): Promise<AuthResponse> {
  const email = input.email.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new HttpError(401, "invalid_credentials", "Email or password doesn't match.");
  }

  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new HttpError(401, "invalid_credentials", "Email or password doesn't match.");
  }

  return authPayload(user);
}

export async function getUserById(id: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    throw new HttpError(401, "unauthenticated", "Account no longer exists.");
  }
  return toPublicUser(user);
}
