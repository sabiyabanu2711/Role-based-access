import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { userApi } from '../services/api.js';

export default function DashboardPage() {
  const { user, isAdmin } = useAuth();
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    userApi
      .listNotes()
      .then((data) => {
        if (active) setNotes(data.notes);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoadingNotes(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAddNote(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const data = await userApi.createNote({ title, content });
      setNotes((prev) => [data.note, ...prev]);
      setTitle('');
      setContent('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteNote(id) {
    setError('');
    try {
      await userApi.deleteNote(id);
      setNotes((prev) => prev.filter((note) => note.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Welcome, {user?.name}</h1>
          <p className="page-subtitle">
            Signed in as <strong>{user?.email}</strong> with{' '}
            <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
              {user?.role}
            </span>{' '}
            privileges.
          </p>
        </div>

        {isAdmin ? (
          <Link to="/admin" className="btn btn-primary">
            Open Admin Panel
          </Link>
        ) : (
          <Link to="/admin" className="btn btn-secondary">
            Test Admin Route (/admin)
          </Link>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Active Role</div>
          <div className="stat-value" style={{ textTransform: 'capitalize' }}>
            {user?.role}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Client Route Guard</div>
          <div className="stat-value" style={{ fontSize: '1.15rem' }}>
            {isAdmin ? 'User + Admin Routes' : 'User Routes Only'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Server Authorization</div>
          <div className="stat-value" style={{ fontSize: '1.15rem' }}>
            JWT + DB Role Check
          </div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Create Personal Note</h2>
          <p className="card-description">
            Protected by <code>authenticate</code> and strictly scoped to your user ID on the server.
          </p>

          <form onSubmit={handleAddNote}>
            <div className="form-group">
              <label className="form-label" htmlFor="note-title">
                Title
              </label>
              <input
                id="note-title"
                type="text"
                className="form-input"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="Weekly task checklist"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="note-content">
                Details
              </label>
              <textarea
                id="note-content"
                className="form-textarea"
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={1000}
                placeholder="Optional note details..."
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Note'}
            </button>
          </form>
        </section>

        <section className="card">
          <h2 className="card-title">Your Notes ({notes.length})</h2>
          <p className="card-description">
            Only the note owner can view or delete these records.
          </p>

          {loadingNotes ? (
            <p className="muted">Loading notes...</p>
          ) : notes.length === 0 ? (
            <p className="muted">No notes yet. Add one on the left to test authenticated persistence.</p>
          ) : (
            <div className="note-list">
              {notes.map((note) => (
                <div key={note.id} className="note-item">
                  <div>
                    <h3 className="note-title">{note.title}</h3>
                    {note.content && <p className="note-body">{note.content}</p>}
                  </div>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDeleteNote(note.id)}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
