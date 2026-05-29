import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Announcements() {
  const { canEdit, profile } = useAuth()
  const [announcements, setAnnouncements] = useState([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ title: '', body: '', pinned: false })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchAnnouncements()

    const channel = supabase
      .channel('announcements-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        fetchAnnouncements()
      })
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchAnnouncements() {
    const { data } = await supabase
      .from('announcements')
      .select('*, profiles(display_name)')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })
    setAnnouncements(data || [])
    setLoading(false)
  }

  async function handlePost(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('announcements').insert({
      title: form.title,
      body: form.body,
      pinned: form.pinned,
      posted_by: profile.id
    })
    setForm({ title: '', body: '', pinned: false })
    setShowForm(false)
    setSaving(false)
  }

  async function handleDelete(id) {
    if (!confirm('Delete this announcement?')) return
    await supabase.from('announcements').delete().eq('id', id)
  }

  async function togglePin(announcement) {
    await supabase.from('announcements').update({ pinned: !announcement.pinned }).eq('id', announcement.id)
  }

  if (loading) return <div className="page-loading">Loading...</div>

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Announcements</h1>
          <p className="page-desc">Team-wide updates from leadership</p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ New Post'}
          </button>
        )}
      </div>

      {showForm && canEdit && (
        <form onSubmit={handlePost} className="card form-card">
          <h3>New Announcement</h3>
          <div className="field-group">
            <label>Title</label>
            <input
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="Announcement title"
              required
            />
          </div>
          <div className="field-group">
            <label>Body</label>
            <textarea
              value={form.body}
              onChange={e => setForm({ ...form, body: e.target.value })}
              placeholder="Write your announcement..."
              rows={4}
              required
            />
          </div>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={form.pinned}
              onChange={e => setForm({ ...form, pinned: e.target.checked })}
            />
            Pin this announcement
          </label>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Posting...' : 'Post Announcement'}
          </button>
        </form>
      )}

      <div className="announcement-list">
        {announcements.length === 0 && (
          <div className="empty-state">No announcements yet.</div>
        )}
        {announcements.map(a => (
          <div key={a.id} className={`card announcement-card ${a.pinned ? 'pinned' : ''}`}>
            {a.pinned && <span className="pin-badge">PINNED</span>}
            <h3>{a.title}</h3>
            <p className="announcement-body">{a.body}</p>
            <div className="card-meta">
              <span>{a.profiles?.display_name || 'Admin'}</span>
              <span>{new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
            </div>
            {canEdit && (
              <div className="card-actions">
                <button className="btn-ghost" onClick={() => togglePin(a)}>
                  {a.pinned ? 'Unpin' : 'Pin'}
                </button>
                <button className="btn-danger" onClick={() => handleDelete(a.id)}>Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
