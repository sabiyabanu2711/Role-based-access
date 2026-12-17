import { updateUserProfile } from '../db/userModel.js';
import { createNote, deleteNoteByIdForUser, listNotesByUser } from '../db/noteModel.js';

/**
 * Creates handlers for authenticated user routes (profile and personal notes).
 */
export function createUserController({ db }) {
  function updateMe(req, res) {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ error: 'Name must be between 2 and 80 characters' });
    }

    const updated = updateUserProfile(db, req.user.id, { name });
    return res.json({ user: updated });
  }

  function getNotes(req, res) {
    const notes = listNotesByUser(db, req.user.id);
    return res.json({ notes });
  }

  function addNote(req, res) {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';

    if (title.length < 1 || title.length > 120) {
      return res.status(400).json({ error: 'Title must be between 1 and 120 characters' });
    }
    if (content.length > 1000) {
      return res.status(400).json({ error: 'Content cannot exceed 1000 characters' });
    }

    const note = createNote(db, { userId: req.user.id, title, content });
    return res.status(201).json({ note });
  }

  function removeNote(req, res) {
    const noteId = Number(req.params.id);
    if (!Number.isInteger(noteId) || noteId <= 0) {
      return res.status(400).json({ error: 'Invalid note ID' });
    }

    const deleted = deleteNoteByIdForUser(db, { id: noteId, userId: req.user.id });
    if (!deleted) {
      return res.status(404).json({ error: 'Note not found' });
    }

    return res.json({ message: 'Note deleted' });
  }

  return { updateMe, getNotes, addNote, removeNote };
}
