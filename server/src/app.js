import express from 'express';
import cors from 'cors';
import { createDatabase } from './db/database.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { createAuthController } from './controllers/authController.js';
import { createUserController } from './controllers/userController.js';
import { createAdminController } from './controllers/adminController.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createUserRoutes } from './routes/userRoutes.js';
import { createAdminRoutes } from './routes/adminRoutes.js';

/**
 * Builds the configured Express application and returns { app, db }.
 */
export function createApp(config) {
  const db = createDatabase(config.dbPath);
  const app = express();

  app.disable('x-powered-by');
  app.use(
    cors({
      origin: config.clientOrigin,
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  const { authenticate, authorizeRoles } = createAuthMiddleware({
    db,
    jwtSecret: config.jwtSecret,
  });

  const authController = createAuthController({
    db,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
  });
  const userController = createUserController({ db });
  const adminController = createAdminController({ db });

  app.use('/api/auth', createAuthRoutes({ authController, authenticate }));
  app.use('/api/users', createUserRoutes({ userController, authenticate, authorizeRoles }));
  app.use('/api/admin', createAdminRoutes({ adminController, authenticate, authorizeRoles }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, db };
}
