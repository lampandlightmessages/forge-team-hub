import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function Dashboard() {
  const { profile, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({ announcements: 0, scheduleItems: 0, devUpdates: 0 })
  const [pinned, setPinned] = useState([])
  const [latestUpdate, setLatestUpdate] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  async function fetchDashboardData() {
    const [annRes, schedRes, devRes, pinnedRes, latestDevRes] = await Promise.all([
      supabase.from('announcements').select('id', { count: 'exact' }),
      supabase.from('weekly_schedule').select('id', { count: 'exact' }),
      supabase.from('dev_updates').select('id', { count: 'exact' }),
      supabase.from('announcements').select('*').eq('pinned', true).order('created_at', { ascending: false }).limit(3),
      supabase.from('dev_updates').select('*').order('posted_at', { ascending: false }).limit(1)
    ])

    setStats({
      announcements: annRes.count || 0,
      scheduleItems: schedRes.count || 0,
      devUpdates: devRes.count || 0
    })
    setPinned(pinnedRes.data || [])
    setLatestUpdate(latestDevRes.data?.[0] || null)
    setLoading(false)
  }

  if (loading) return <div className="page-loading">Loading...</div>

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="page">
      <div className="dashboard-welcome">
        <h1>{greeting}, {profile?.display_name?.split(' ')[0]}.</h1>
        <p>Here is what is happening with the Forge team.</p>
      </div>

      <div className="stat-row">
        <div className="stat-card" onClick={() => navigate('/announcements')}>
          <div className="stat-icon">📣</div>
          <div className="stat-info">
            <span className="stat-num">{stats.announcements}</span>
            <span className="stat-label">Announcements</span>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/schedule')}>
          <div className="stat-icon">📅</div>
          <div className="stat-info">
            <span className="stat-num">{stats.scheduleItems}</span>
            <span className="stat-label">Schedule Items</span>
          </div>
        </div>
        <div className="stat-card" onClick={() => navigate('/dev-updates')}>
          <div className="stat-icon">⚙️</div>
          <div className="stat-info">
            <span className="stat-num">{stats.devUpdates}</span>
            <span className="stat-label">Dev Updates</span>
          </div>
        </div>
      </div>

      {pinned.length > 0 && (
        <div className="dashboard-section">
          <h2>Pinned Announcements</h2>
          <div className="pinned-list">
            {pinned.map(a => (
              <div key={a.id} className="card pinned-preview" onClick={() => navigate('/announcements')}>
                <span className="pin-badge">PINNED</span>
                <h4>{a.title}</h4>
                <p>{a.body.length > 120 ? a.body.slice(0, 120) + '...' : a.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {latestUpdate && (
        <div className="dashboard-section">
          <h2>Latest Dev Update</h2>
          <div className="card latest-update" onClick={() => navigate('/dev-updates')}>
            <div className="update-header">
              <span className="version-badge">{latestUpdate.version}</span>
              <span className="update-date">
                {new Date(latestUpdate.posted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
            <p>{latestUpdate.summary}</p>
          </div>
        </div>
      )}
    </div>
  )
}
