import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const ROLES = ['admin', 'assistant', 'viewer']

export default function Team() {
  const { isAdmin, profile } = useAuth()
  const navigate = useNavigate()
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAdmin) { navigate('/dashboard'); return }
    fetchMembers()
  }, [isAdmin])

  async function fetchMembers() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true })
    setMembers(data || [])
    setLoading(false)
  }

  async function updateRole(id, role) {
    await supabase.from('profiles').update({ role }).eq('id', id)
    fetchMembers()
  }

  if (loading) return <div className="page-loading">Loading...</div>

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Team Members</h1>
          <p className="page-desc">Manage team access and roles</p>
        </div>
      </div>

      <div className="card">
        <p className="team-note">
          To add a new team member, create their account in your Supabase Auth dashboard, then insert a row in the <code>profiles</code> table with their user ID and assign a role here.
        </p>
      </div>

      <div className="team-table">
        <div className="table-header">
          <span>Name</span>
          <span>Email</span>
          <span>Role</span>
          <span>Joined</span>
        </div>
        {members.map(m => (
          <div key={m.id} className={`table-row ${m.id === profile?.id ? 'current-user' : ''}`}>
            <span className="member-name">
              {m.display_name}
              {m.id === profile?.id && <span className="you-badge">You</span>}
            </span>
            <span className="member-email">{m.email}</span>
            <span>
              {m.id === profile?.id ? (
                <span className={`role-badge role-${m.role}`}>{m.role}</span>
              ) : (
                <select
                  value={m.role}
                  onChange={e => updateRole(m.id, e.target.value)}
                  className={`role-select role-${m.role}`}
                >
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              )}
            </span>
            <span className="member-joined">
              {new Date(m.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
