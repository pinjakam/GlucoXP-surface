import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/httpError";
import { requireAuth } from "../middleware/requireAuth";
import { getUserById, loginUser, registerUser } from "../services/userService";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Use at least 8 characters."),
  displayName: z.string().trim().min(2, "Add the name you want GlucoXP to use."),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

authRouter.post("/register", async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);
    const result = await registerUser(body);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post("/login", async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);
    const result = await loginUser(body);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.get("/me", requireAuth, async (req, res, next) => {
  try {
    if (!req.user) {
      throw new HttpError(401, "unauthenticated", "Missing bearer token.");
    }
    const user = await getUserById(req.user.id);
    res.json({ user });
  } catch (error) {
    next(error);
  }
});
