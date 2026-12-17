import {
  deleteUserById,
  findSafeUserById,
  getUserStats,
  listAllUsers,
  updateUserRole,
  updateUserStatus,
} from '../db/userModel.js';
import { listAuditLogs, recordAudit } from '../db/auditModel.js';

const VALID_ROLES = new Set(['user', 'admin']);

function parseTargetUserId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/**
 * Creates admin-only controllers for managing users, roles, and audit logs.
 */
export function createAdminController({ db }) {
  function getOverview(_req, res) {
    const stats = getUserStats(db);
    const users = listAllUsers(db);
    const auditLogs = listAuditLogs(db, 40);
    return res.json({ stats, users, auditLogs });
  }

  function changeRole(req, res) {
    const targetId = parseTargetUserId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    const role = req.body?.role;
    if (!VALID_ROLES.has(role)) {
      return res.status(400).json({ error: "Role must be 'user' or 'admin'" });
    }

    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot change your own role' });
    }

    const existing = findSafeUserById(db, targetId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updated = updateUserRole(db, targetId, role);
    recordAudit(db, {
      actorId: req.user.id,
      actorEmail: req.user.email,
      action: 'ROLE_UPDATED',
      details: `Changed ${existing.email} from '${existing.role}' to '${role}'`,
    });

    return res.json({ user: updated });
  }

  function changeStatus(req, res) {
    const targetId = parseTargetUserId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    if (typeof req.body?.isActive !== 'boolean') {
      return res.status(400).json({ error: 'isActive boolean field is required' });
    }

    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot disable your own account' });
    }

    const existing = findSafeUserById(db, targetId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const updated = updateUserStatus(db, targetId, req.body.isActive);
    recordAudit(db, {
      actorId: req.user.id,
      actorEmail: req.user.email,
      action: 'STATUS_UPDATED',
      details: `${req.body.isActive ? 'Enabled' : 'Disabled'} account ${existing.email}`,
    });

    return res.json({ user: updated });
  }

  function removeUser(req, res) {
    const targetId = parseTargetUserId(req.params.id);
    if (!targetId) {
      return res.status(400).json({ error: 'Invalid user ID' });
    }

    if (targetId === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }

    const existing = findSafeUserById(db, targetId);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    deleteUserById(db, targetId);
    recordAudit(db, {
      actorId: req.user.id,
      actorEmail: req.user.email,
      action: 'USER_DELETED',
      details: `Deleted account ${existing.email}`,
    });

    return res.json({ message: 'User deleted' });
  }

  return { getOverview, changeRole, changeStatus, removeUser };
}
