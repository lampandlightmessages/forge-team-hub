import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const CONTENT_TYPES = ['Long-form Video', 'Short / Reel', 'Podcast', 'Blog Post', 'Social Post', 'Live Stream', 'Other']

export default function Schedule() {
  const { canEdit, profile } = useAuth()
  const [schedule, setSchedule] = useState([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [form, setForm] = useState({ day_of_week: 'Monday', content_type: 'Long-form Video', title: '', notes: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSchedule()

    const channel = supabase
      .channel('schedule-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'weekly_schedule' }, () => fetchSchedule())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'schedule_items' }, () => fetchSchedule())
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [])

  async function fetchSchedule() {
    const { data } = await supabase
      .from('weekly_schedule')
      .select('*, schedule_items(*, profiles(display_name))')
      .order('sort_order', { ascending: true })
    setSchedule(data || [])
    setLoading(false)
  }

  async function handleAdd(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('weekly_schedule').insert({
      day_of_week: form.day_of_week,
      content_type: form.content_type,
      title: form.title,
      notes: form.notes,
      sort_order: DAYS.indexOf(form.day_of_week)
    })
    setForm({ day_of_week: 'Monday', content_type: 'Long-form Video', title: '', notes: '' })
    setShowAddForm(false)
    setSaving(false)
  }

  async function handleDelete(id) {
    if (!confirm('Remove this schedule item?')) return
    await supabase.from('weekly_schedule').delete().eq('id', id)
  }

  async function toggleItem(item) {
    const alreadyDone = item.completed_by === profile.id
    await supabase.from('schedule_items').upsert({
      id: item.id || undefined,
      schedule_id: item.schedule_id,
      completed: !item.completed,
      completed_by: alreadyDone ? null : profile.id,
      completed_at: alreadyDone ? null : new Date().toISOString()
    })
  }

  async function handleUpdateNotes(id, notes) {
    await supabase.from('weekly_schedule').update({ notes }).eq('id', id)
    setEditingId(null)
  }

  if (loading) return <div className="page-loading">Loading...</div>

  const grouped = DAYS.reduce((acc, day) => {
    acc[day] = schedule.filter(s => s.day_of_week === day)
    return acc
  }, {})

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Weekly Schedule</h1>
          <p className="page-desc">Upload and content calendar for the team</p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
            {showAddForm ? 'Cancel' : '+ Add Item'}
          </button>
        )}
      </div>

      {showAddForm && canEdit && (
        <form onSubmit={handleAdd} className="card form-card">
          <h3>Add Schedule Item</h3>
          <div className="form-row">
            <div className="field-group">
              <label>Day</label>
              <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: e.target.value })}>
                {DAYS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div className="field-group">
              <label>Content Type</label>
              <select value={form.content_type} onChange={e => setForm({ ...form, content_type: e.target.value })}>
                {CONTENT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div className="field-group">
            <label>Title / Description</label>
            <input
              value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. LLE Episode 3 - UFO Deception"
              required
            />
          </div>
          <div className="field-group">
            <label>Notes (optional)</label>
            <textarea
              value={form.notes}
              onChange={e => setForm({ ...form, notes: e.target.value })}
              placeholder="Any production notes..."
              rows={2}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Adding...' : 'Add to Schedule'}
          </button>
        </form>
      )}

      <div className="schedule-grid">
        {DAYS.map(day => {
          const items = grouped[day]
          if (items.length === 0 && !canEdit) return null
          return (
            <div key={day} className="day-block">
              <div className="day-label">{day}</div>
              {items.length === 0 && (
                <div className="empty-day">No items</div>
              )}
              {items.map(item => {
                const checkItem = item.schedule_items?.[0]
                const isDone = checkItem?.completed
                return (
                  <div key={item.id} className={`schedule-item ${isDone ? 'completed' : ''}`}>
                    <div className="schedule-item-top">
                      <button
                        className={`check-btn ${isDone ? 'checked' : ''}`}
                        onClick={() => toggleItem({ ...(checkItem || {}), schedule_id: item.id })}
                        title={isDone ? 'Mark incomplete' : 'Mark complete'}
                      >
                        {isDone ? '✓' : ''}
                      </button>
                      <div className="schedule-item-info">
                        <span className="content-type-badge">{item.content_type}</span>
                        <span className="schedule-title">{item.title}</span>
                      </div>
                      {canEdit && (
                        <button className="btn-danger-sm" onClick={() => handleDelete(item.id)}>×</button>
                      )}
                    </div>
                    {item.notes && editingId !== item.id && (
                      <p className="schedule-notes" onClick={() => canEdit && setEditingId(item.id)}>{item.notes}</p>
                    )}
                    {editingId === item.id && canEdit && (
                      <EditNotes initial={item.notes} onSave={notes => handleUpdateNotes(item.id, notes)} onCancel={() => setEditingId(null)} />
                    )}
                    {isDone && checkItem?.profiles && (
                      <p className="completed-by">Completed by {checkItem.profiles.display_name}</p>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function EditNotes({ initial, onSave, onCancel }) {
  const [val, setVal] = useState(initial || '')
  return (
    <div className="edit-notes">
      <textarea value={val} onChange={e => setVal(e.target.value)} rows={2} />
      <div className="edit-actions">
        <button className="btn-primary-sm" onClick={() => onSave(val)}>Save</button>
        <button className="btn-ghost-sm" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}
