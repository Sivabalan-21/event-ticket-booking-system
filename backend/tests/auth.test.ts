import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

const app = createApp();

describe('Authentication API', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token without exposing passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'Jane.Doe@Example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        id: expect.any(String),
        name: 'Jane Doe',
        email: 'jane.doe@example.com',
        role: 'USER',
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('password');
    });

    it('ignores client-supplied role and always registers with USER role', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('rejects duplicate email registration with 409 Conflict', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'Password123!',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'Password123!',
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/i);
    });

    it('rejects invalid input such as short password, bad email, or missing name', async () => {
      const missingName = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'valid@example.com',
        password: 'Password123!',
      });
      expect(missingName.status).toBe(400);

      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Valid Name',
        email: 'not-an-email',
        password: 'Password123!',
      });
      expect(badEmail.status).toBe(400);

      const shortPassword = await request(app).post('/api/auth/register').send({
        name: 'Valid Name',
        email: 'valid2@example.com',
        password: '123',
      });
      expect(shortPassword.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates an existing user and returns a valid JWT token', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'SecretPassword1!',
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'SecretPassword1!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Login User',
        email: 'login@example.com',
        role: 'USER',
      });
      expect(res.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects wrong password or unknown user with 401 Unauthorized', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login2@example.com',
        password: 'SecretPassword1!',
      });

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'login2@example.com',
        password: 'WrongPassword!',
      });
      expect(wrongPass.status).toBe(401);

      const unknownUser = await request(app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'SecretPassword1!',
      });
      expect(unknownUser.status).toBe(401);
    });

    it('rejects missing credentials with 400 Bad Request', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'only-email@example.com',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('JWT Protected Route (GET /api/auth/me)', () => {
    it('rejects unauthenticated or malformed token requests with 401', async () => {
      const noToken = await request(app).get('/api/auth/me');
      expect(noToken.status).toBe(401);

      const badPrefix = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Token invalid');
      expect(badPrefix.status).toBe(401);

      const invalidJwt = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer not.a.valid.jwt');
      expect(invalidJwt.status).toBe(401);
    });

    it('returns the current authenticated user when given a valid Bearer token', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Auth Me User',
        email: 'authme@example.com',
        password: 'Password123!',
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.user).toMatchObject({
        name: 'Auth Me User',
        email: 'authme@example.com',
        role: 'USER',
      });
    });
  });
});
