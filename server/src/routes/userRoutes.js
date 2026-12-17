import { Router } from 'express';

/**
 * Protected user endpoints (accessible to both 'user' and 'admin' roles).
 */
export function createUserRoutes({ userController, authenticate, authorizeRoles }) {
  const router = Router();

  router.use(authenticate, authorizeRoles('user', 'admin'));

  router.patch('/me', userController.updateMe);
  router.get('/notes', userController.getNotes);
  router.post('/notes', userController.addNote);
  router.delete('/notes/:id', userController.removeNote);

  return router;
}
