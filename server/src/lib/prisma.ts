import { PrismaClient } from "../../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "../config/env.js";

// Create the PostgreSQL adapter
const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
});

// Create one reusable Prisma Client instance
const prisma = new PrismaClient({
  adapter,
});

export default prisma;