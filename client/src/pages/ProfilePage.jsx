import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { userApi } from '../services/api.js';

export default function ProfilePage() {
  const { user, setUser, isAdmin } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [statusMessage, setStatusMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setStatusMessage('');
    setSaving(true);

    try {
      const data = await userApi.updateProfile({ name });
      setUser(data.user);
      setStatusMessage('Profile updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Profile</h1>
          <p className="page-subtitle">Your authenticated account details</p>
        </div>
      </div>

      <div className="grid-2">
        <section className="card">
          <h2 className="card-title">Account Summary</h2>
          <p className="card-description">
            Role assignments are managed exclusively by administrators on the server.
          </p>

          <div className="meta-list">
            <div className="meta-label">User ID</div>
            <div>#{user?.id}</div>

            <div className="meta-label">Email</div>
            <div>{user?.email}</div>

            <div className="meta-label">Role</div>
            <div>
              <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-user'}`}>
                {user?.role}
              </span>
            </div>

            <div className="meta-label">Status</div>
            <div>
              <span className={`badge ${user?.is_active ? 'badge-active' : 'badge-disabled'}`}>
                {user?.is_active ? 'Active' : 'Disabled'}
              </span>
            </div>

            <div className="meta-label">Created</div>
            <div>{user?.created_at}</div>
          </div>
        </section>

        <section className="card">
          <h2 className="card-title">Update Display Name</h2>
          <p className="card-description">
            Sends <code>PATCH /api/users/me</code> with only the allowed <code>name</code> field.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          {statusMessage && (
            <div className="alert alert-success" role="status">
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label" htmlFor="profile-name">
                Full name
              </label>
              <input
                id="profile-name"
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                maxLength={80}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
