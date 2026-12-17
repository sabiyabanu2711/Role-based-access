/**
 * Lists notes owned by the given user, newest first.
 */
export function listNotesByUser(db, userId) {
  return db
    .prepare(
      'SELECT id, user_id, title, content, created_at FROM notes WHERE user_id = ? ORDER BY id DESC'
    )
    .all(userId);
}

/**
 * Creates a note owned by the given user.
 */
export function createNote(db, { userId, title, content }) {
  const result = db
    .prepare('INSERT INTO notes (user_id, title, content) VALUES (?, ?, ?)')
    .run(userId, title, content);

  return db
    .prepare('SELECT id, user_id, title, content, created_at FROM notes WHERE id = ?')
    .get(Number(result.lastInsertRowid));
}

/**
 * Deletes a note only if it belongs to the requesting user.
 */
export function deleteNoteByIdForUser(db, { id, userId }) {
  const result = db
    .prepare('DELETE FROM notes WHERE id = ? AND user_id = ?')
    .run(id, userId);
  return result.changes > 0;
}
