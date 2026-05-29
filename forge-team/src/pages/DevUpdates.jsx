import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function DevUpdates() {
  const { canEdit, profile } = useAuth()
  const [updates, setUpdates] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ version: '', summary: '', details: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchUpdates()

    const channel = supabase
      .channel('dev-updates-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'dev_updates' }, () => fetchUpdates())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchUpdates() {
    const { data } = await supabase
      .from('dev_updates')
      .select('*, profiles(display_name)')
      .order('posted_at', { ascending: false })
    setUpdates(data || [])
    setLoading(false)
  }

  async function handlePost(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('dev_updates').insert({
      version: form.version,
      summary: form.summary,
      details: form.details,
      posted_by: profile.id,
      posted_at: new Date().toISOString()
    })
    setForm({ version: '', summary: '', details: '' })
    setShowForm(false)
    setSaving(false)
  }

  async function handleDelete(id) {
    if (!confirm('Delete this update?')) return
    await supabase.from('dev_updates').delete().eq('id', id)
  }

  if (loading) return <div className="page-loading">Loading...</div>

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Dev Updates</h1>
          <p className="page-desc">Forge app version history and release notes</p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ New Update'}
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form onSubmit={handlePost} className="card form-card">
          <h3>New Dev Update</h3>
          <div className="field-group">
            <label>Version</label>
            <input
              value={form.version}
              onChange={e => setForm({ ...form, version: e.target.value })}
              placeholder="e.g. v3.9"
              required
            />
          </div>
          <div className="field-group">
            <label>Summary</label>
            <input
              value={form.summary}
              onChange={e => setForm({ ...form, summary: e.target.value })}
              placeholder="One-line description of this release"
              required
            />
          </div>
          <div className="field-group">
            <label>Details</label>
            <textarea
              value={form.details}
              onChange={e => setForm({ ...form, details: e.target.value })}
              placeholder="Full release notes, bug fixes, new features..."
              rows={5}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Posting...' : 'Post Update'}
          </button>
        </form>
      )}

      <div className="update-timeline">
        {updates.length === 0 && <div className="empty-state">No dev updates yet.</div>}
        {updates.map((u, i) => (
          <div key={u.id} className="update-entry">
            <div className="update-connector">
              <div className="update-dot" />
              {i < updates.length - 1 && <div className="update-line" />}
            </div>
            <div className="card update-card">
              <div className="update-header">
                <span className="version-badge">{u.version}</span>
                <span className="update-date">
                  {new Date(u.posted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>
              <h3>{u.summary}</h3>
              {u.details && <pre className="update-details">{u.details}</pre>}
              <div className="card-meta">
                <span>Posted by {u.profiles?.display_name || 'Admin'}</span>
              </div>
              {canEdit && (
                <div className="card-actions">
                  <button className="btn-danger" onClick={() => handleDelete(u.id)}>Delete</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
