const SAFE_USER_COLUMNS = 'id, name, email, role, is_active, created_at';

/**
 * Finds a user record including password_hash strictly for authentication checks.
 */
export function findUserByEmail(db, email) {
  return db
    .prepare(
      'SELECT id, name, email, password_hash, role, is_active, created_at FROM users WHERE email = ?'
    )
    .get(email);
}

/**
 * Finds a user record without exposing password_hash.
 */
export function findSafeUserById(db, id) {
  return db.prepare(`SELECT ${SAFE_USER_COLUMNS} FROM users WHERE id = ?`).get(id);
}

/**
 * Lists all users ordered newest first without exposing password hashes.
 */
export function listAllUsers(db) {
  return db.prepare(`SELECT ${SAFE_USER_COLUMNS} FROM users ORDER BY id DESC`).all();
}

/**
 * Inserts a new user and returns the safe user projection.
 */
export function createUser(db, { name, email, passwordHash, role = 'user' }) {
  const result = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name, email, passwordHash, role);

  return findSafeUserById(db, Number(result.lastInsertRowid));
}

/**
 * Updates only the user's display name.
 */
export function updateUserProfile(db, id, { name }) {
  db.prepare('UPDATE users SET name = ? WHERE id = ?').run(name, id);
  return findSafeUserById(db, id);
}

/**
 * Updates a user's role ('user' or 'admin').
 */
export function updateUserRole(db, id, role) {
  db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id);
  return findSafeUserById(db, id);
}

/**
 * Enables or disables a user account.
 */
export function updateUserStatus(db, id, isActive) {
  db.prepare('UPDATE users SET is_active = ? WHERE id = ?').run(isActive ? 1 : 0, id);
  return findSafeUserById(db, id);
}

/**
 * Deletes a user by id and reports whether a row was removed.
 */
export function deleteUserById(db, id) {
  const result = db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return result.changes > 0;
}

/**
 * Returns summary user counts for the admin dashboard.
 */
export function getUserStats(db) {
  return db
    .prepare(
      `SELECT
        COUNT(*) AS totalUsers,
        SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminCount,
        SUM(CASE WHEN role = 'user' THEN 1 ELSE 0 END) AS userCount,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeCount
      FROM users`
    )
    .get();
}
