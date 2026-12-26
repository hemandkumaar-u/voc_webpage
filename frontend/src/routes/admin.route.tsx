import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export function AdminRoute() {
  const { isAuthenticated, isLeaderOrAdmin, loading } = useAuth();

  if (loading) {
    return (
      <div className="container page-section">
        <div className="skeleton" style={{ height: 120 }} />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return isLeaderOrAdmin ? <Outlet /> : <Navigate to="/dashboard" replace />;
}
