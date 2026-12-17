import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="center-state">
      <div className="card" style={{ maxWidth: 440 }}>
        <div className="status-code">404</div>
        <h1 className="page-title">Page Not Found</h1>
        <p className="page-subtitle" style={{ marginBottom: '1.25rem' }}>
          The page you requested does not exist.
        </p>
        <Link to="/dashboard" className="btn btn-primary">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
}
