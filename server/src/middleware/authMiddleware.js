import jwt from 'jsonwebtoken';
import { findSafeUserById } from '../db/userModel.js';
import { recordAudit } from '../db/auditModel.js';

/**
 * Creates authentication and role-authorization middlewares bound to the DB and JWT secret.
 */
export function createAuthMiddleware({ db, jwtSecret }) {
  function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(401).json({ error: 'Invalid token subject' });
    }

    const user = findSafeUserById(db, userId);
    if (!user) {
      return res.status(401).json({ error: 'Account no longer exists' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account has been disabled' });
    }

    req.user = user;
    return next();
  }

  function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (!allowedRoles.includes(req.user.role)) {
        recordAudit(db, {
          actorId: req.user.id,
          actorEmail: req.user.email,
          action: 'ACCESS_DENIED',
          details: `${req.method} ${req.originalUrl} blocked for role '${req.user.role}'`,
        });

        return res.status(403).json({
          error: 'Forbidden: you do not have permission to access this resource',
        });
      }

      return next();
    };
  }

  return { authenticate, authorizeRoles };
}
