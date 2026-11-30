import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config";
import { errorHandler } from "./middleware/errorHandler";
import { carbsRouter } from "./routes/carbs";
import { healthRouter } from "./routes/health";
import { insulinSettingsRouter } from "./routes/insulinSettings";
import { readingsRouter } from "./routes/readings";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: config.frontendOrigins,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.use(express.json({ limit: "32kb" }));

  app.use(healthRouter);
  app.use(readingsRouter);
  app.use(carbsRouter);
  app.use(insulinSettingsRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: { code: "not_found", message: "Route not found." } });
  });
  app.use(errorHandler);

  return app;
}
