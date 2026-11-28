import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

const databaseUrl =
  process.env.DATABASE_URL?.trim() ||
  process.env.database_PRISMA_DATABASE_URL?.trim() ||
  process.env.database_DATABASE_URL?.trim() ||
  process.env.database_POSTGRES_URL?.trim();

// Vercel PostgreSQL integration variables are server-side aliases. Resolve the
// Prisma URL before creating the client; never log or expose the connection string.
if (databaseUrl) process.env.DATABASE_URL = databaseUrl;

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
