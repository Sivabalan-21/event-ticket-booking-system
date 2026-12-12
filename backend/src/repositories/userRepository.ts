import { User } from '@prisma/client';
import { prisma } from '../config/database';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
  role: string;
}

/**
 * Data access layer for User entities.
 */
export const userRepository = {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  },

  async findById(id: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { id } });
  },

  async create(data: CreateUserInput): Promise<User> {
    return prisma.user.create({ data });
  },
};
