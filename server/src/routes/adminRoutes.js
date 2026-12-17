import { Router } from 'express';

/**
 * Admin-only endpoints protected by authentication and 'admin' role authorization.
 */
export function createAdminRoutes({ adminController, authenticate, authorizeRoles }) {
  const router = Router();

  router.use(authenticate, authorizeRoles('admin'));

  router.get('/overview', adminController.getOverview);
  router.patch('/users/:id/role', adminController.changeRole);
  router.patch('/users/:id/status', adminController.changeStatus);
  router.delete('/users/:id', adminController.removeUser);

  return router;
}
