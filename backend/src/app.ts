import express, { Express } from 'express';
import cors from 'cors';
import { env } from './config/env';

/**
 * Creates and configures the Express application without binding to a port,
 * enabling clean integration testing with Supertest.
 */
export function createApp(): Express {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
