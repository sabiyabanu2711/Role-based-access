import { Router } from 'express';

/**
 * Auth endpoints: public register/login and authenticated /me.
 */
export function createAuthRoutes({ authController, authenticate }) {
  const router = Router();

  router.post('/register', authController.register);
  router.post('/login', authController.login);
  router.get('/me', authenticate, authController.me);

  return router;
}
