/**
 * Appends a security or access-control event to the audit log.
 */
export function recordAudit(db, { actorId = null, actorEmail = null, action, details = '' }) {
  db.prepare(
    'INSERT INTO audit_logs (actor_id, actor_email, action, details) VALUES (?, ?, ?, ?)'
  ).run(actorId, actorEmail, action, details);
}

/**
 * Returns the most recent audit log entries for admin inspection.
 */
export function listAuditLogs(db, limit = 50) {
  return db
    .prepare(
      'SELECT id, actor_id, actor_email, action, details, created_at FROM audit_logs ORDER BY id DESC LIMIT ?'
    )
    .all(limit);
}
