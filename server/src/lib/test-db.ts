import prisma from "./prisma.js";

async function main() {
  try {
    await prisma.$connect();

    console.log("Successfully connected to PostgreSQL!");

    const userCount = await prisma.user.count();

    console.log(`Total users in database: ${userCount}`);
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

main();