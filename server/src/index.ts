import app from "./app.js";
import { env } from "./config/env.js";
import prisma from "./lib/prisma.js";

async function startServer() {
  try {
    // Connect to PostgreSQL before starting the API
    await prisma.$connect();

    console.log("Successfully connected to PostgreSQL!");

    // Start Express server
    const server = app.listen(env.PORT, () => {
      console.log(`TaskFlow API running on port ${env.PORT}`);
    });

    // Graceful shutdown
    const shutdown = async () => {
      console.log("Shutting down TaskFlow API...");

      server.close(async () => {
        await prisma.$disconnect();
        console.log("Database connection closed.");
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

  } catch (error) {
    console.error("Failed to start TaskFlow API:", error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

startServer();