import bcrypt from 'bcryptjs';
import request from 'supertest';
import { Express } from 'express';
import { prisma } from '../../src/config/database';

export interface TestAuthContext {
  userId: string;
  email: string;
  token: string;
}

export async function createAuthenticatedUser(
  app: Express,
  options: { name?: string; email?: string; password?: string; role?: 'USER' | 'ADMIN' } = {}
): Promise<TestAuthContext> {
  const email = options.email ?? `user-${Date.now()}-${Math.random().toString(36).slice(2)}@test.com`;
  const password = options.password ?? 'TestPass123!';
  const name = options.name ?? 'Test User';
  const role = options.role ?? 'USER';

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await prisma.user.create({
    data: { name, email: email.toLowerCase(), passwordHash, role },
  });

  const loginRes = await request(app).post('/api/auth/login').send({ email, password });

  return {
    userId: created.id,
    email: created.email,
    token: loginRes.body.token,
  };
}

export function futureIso(daysAhead: number, hour = 18): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
}

export function pastIso(daysAgo: number): string {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(18, 0, 0, 0);
  return date.toISOString();
}
