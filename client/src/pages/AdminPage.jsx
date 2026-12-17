import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { adminApi } from '../services/api.js';

export default function AdminPage() {
  const { user: currentUser } = useAuth();
  const [overview, setOverview] = useState({
    stats: { totalUsers: 0, adminCount: 0, userCount: 0, activeCount: 0 },
    users: [],
    auditLogs: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);

  const loadOverview = useCallback(async () => {
    try {
      const data = await adminApi.getOverview();
      setOverview(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  async function handleRoleChange(targetUser) {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    setError('');
    setNotice('');
    setBusyUserId(targetUser.id);

    try {
      await adminApi.updateRole(targetUser.id, nextRole);
      setNotice(`Updated ${targetUser.email} to '${nextRole}'.`);
      await loadOverview();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleStatusToggle(targetUser) {
    const nextActive = !Boolean(targetUser.is_active);
    setError('');
    setNotice('');
    setBusyUserId(targetUser.id);

    try {
      await adminApi.updateStatus(targetUser.id, nextActive);
      setNotice(`${nextActive ? 'Enabled' : 'Disabled'} ${targetUser.email}.`);
      await loadOverview();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDelete(targetUser) {
    if (!window.confirm(`Delete user ${targetUser.email}? This action cannot be undone.`)) {
      return;
    }

    setError('');
    setNotice('');
    setBusyUserId(targetUser.id);

    try {
      await adminApi.deleteUser(targetUser.id);
      setNotice(`Deleted ${targetUser.email}.`);
      await loadOverview();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Panel</h1>
          <p className="page-subtitle">
            Protected by client-side <code>allowedRoles=[&apos;admin&apos;]</code> and server{' '}
            <code>authorizeRoles(&apos;admin&apos;)</code>.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Users</div>
          <div className="stat-value">{overview.stats.totalUsers ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Admins</div>
          <div className="stat-value">{overview.stats.adminCount ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Standard Users</div>
          <div className="stat-value">{overview.stats.userCount ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Accounts</div>
          <div className="stat-value">{overview.stats.activeCount ?? 0}</div>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="alert alert-success" role="status">
          {notice}
        </div>
      )}

      <section className="card">
        <h2 className="card-title">User &amp; Role Management</h2>
        <p className="card-description">
          Promote or demote users, disable compromised accounts, or remove accounts. Self-lockout actions are blocked on the server.
        </p>

        {loading ? (
          <p className="muted">Loading users...</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {overview.users.map((row) => {
                  const isSelf = row.id === currentUser?.id;
                  const busy = busyUserId === row.id;

                  return (
                    <tr key={row.id}>
                      <td>
                        <strong>{row.name}</strong> {isSelf && <span className="muted">(You)</span>}
                      </td>
                      <td>{row.email}</td>
                      <td>
                        <span
                          className={`badge ${row.role === 'admin' ? 'badge-admin' : 'badge-user'}`}
                        >
                          {row.role}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${row.is_active ? 'badge-active' : 'badge-disabled'}`}
                        >
                          {row.is_active ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td>
                        <div className="actions-row">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf || busy}
                            onClick={() => handleRoleChange(row)}
                          >
                            {row.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={isSelf || busy}
                            onClick={() => handleStatusToggle(row)}
                          >
                            {row.is_active ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={isSelf || busy}
                            onClick={() => handleDelete(row)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Security Audit Log</h2>
        <p className="card-description">
          Recent sign-ins, registrations, role changes, and blocked unauthorized access attempts.
        </p>

        {overview.auditLogs.length === 0 ? (
          <p className="muted">No audit events recorded yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Time (UTC)</th>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {overview.auditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.created_at}</td>
                    <td>
                      <span
                        className={`badge ${
                          entry.action === 'ACCESS_DENIED' || entry.action === 'LOGIN_FAILED'
                            ? 'badge-warn'
                            : 'badge-user'
                        }`}
                      >
                        {entry.action}
                      </span>
                    </td>
                    <td>{entry.actor_email || '—'}</td>
                    <td>{entry.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
