import { createApp } from "./app";
import { config } from "./config";

async function main() {
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`stats-service listening on :${config.port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
