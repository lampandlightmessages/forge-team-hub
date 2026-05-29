import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="splash-loading">
        <div className="brand-mark large">F</div>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  return children
}
