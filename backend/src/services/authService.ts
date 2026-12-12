import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { User } from '@prisma/client';
import { env } from '../config/env';
import { userRepository } from '../repositories/userRepository';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../utils/errors';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  name: unknown;
  email: unknown;
  password: unknown;
}

export interface LoginInput {
  email: unknown;
  password: unknown;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function normalizeEmail(rawEmail: unknown): string {
  if (typeof rawEmail !== 'string') {
    throw new BadRequestError('A valid email address is required');
  }
  const normalized = rawEmail.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalized)) {
    throw new BadRequestError('A valid email address is required');
  }
  return normalized;
}

function signToken(user: User): string {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    env.jwtSecret,
    options
  );
}

/**
 * Handles user registration, credential authentication, and profile retrieval.
 */
export const authService = {
  async register(input: RegisterInput): Promise<AuthResult> {
    if (typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new BadRequestError('Name is required');
    }
    const email = normalizeEmail(input.email);

    if (typeof input.password !== 'string' || input.password.length < 6) {
      throw new BadRequestError('Password must be at least 6 characters long');
    }

    const existing = await userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    // Always assign USER role on public registration to prevent privilege escalation.
    const user = await userRepository.create({
      name: input.name.trim(),
      email,
      passwordHash,
      role: 'USER',
    });

    return {
      token: signToken(user),
      user: sanitizeUser(user),
    };
  },

  async login(input: LoginInput): Promise<AuthResult> {
    if (typeof input.email !== 'string' || typeof input.password !== 'string' || !input.password) {
      throw new BadRequestError('Email and password are required');
    }

    const email = normalizeEmail(input.email);
    const user = await userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return {
      token: signToken(user),
      user: sanitizeUser(user),
    };
  },

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await userRepository.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }
    return sanitizeUser(user);
  },
};
