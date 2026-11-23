import { createApp } from "./app";
import { config } from "./config";
import { prisma } from "./db";

async function main() {
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`glucose-service listening on :${config.port}`);
  });

  const shutdown = async () => {
    server.close();
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch(async (error) => {
  console.error(error);
  await prisma.$disconnect();
  process.exit(1);
});
