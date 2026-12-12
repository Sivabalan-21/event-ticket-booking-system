import { PrismaClient } from '@prisma/client';

/**
 * Shared Prisma client instance for database persistence.
 * Uses SQLite file storage configured via DATABASE_URL.
 */
export const prisma = new PrismaClient();
