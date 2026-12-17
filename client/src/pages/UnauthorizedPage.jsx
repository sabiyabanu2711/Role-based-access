import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  const location = useLocation();
  const attemptedPath = location.state?.attemptedPath || '/admin';
  const requiredRoles = location.state?.requiredRoles || ['admin'];

  return (
    <div className="center-state">
      <div className="card" style={{ maxWidth: 480 }}>
        <div className="status-code">403</div>
        <h1 className="page-title">Access Denied</h1>
        <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
          Your current role (<strong>{user?.role || 'guest'}</strong>) does not have permission to
          open <code>{attemptedPath}</code>. Required role: <strong>{requiredRoles.join(', ')}</strong>.
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
