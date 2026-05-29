import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: '⬡' },
  { path: '/announcements', label: 'Announcements', icon: '📣' },
  { path: '/schedule', label: 'Schedule', icon: '📅' },
  { path: '/dev-updates', label: 'Dev Updates', icon: '⚙️' },
]

export default function Sidebar() {
  const { profile, signOut, isAdmin } = useAuth()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login')
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-mark">F</div>
        <div className="brand-text">
          <span className="brand-title">FORGE</span>
          <span className="brand-sub">Team Hub</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink
            to="/team"
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">👥</span>
            <span>Team</span>
          </NavLink>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{profile?.display_name?.[0]?.toUpperCase() || '?'}</div>
          <div className="user-details">
            <span className="user-name">{profile?.display_name}</span>
            <span className={`role-badge role-${profile?.role}`}>{profile?.role}</span>
          </div>
        </div>
        <button className="btn-signout" onClick={handleSignOut}>Sign Out</button>
      </div>
    </aside>
  )
}
