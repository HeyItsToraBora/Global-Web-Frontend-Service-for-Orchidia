import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'

const ROLES = ['admin', 'accountant', 'guard']

export default function Staff() {
  const { t } = useI18n()
  const me = useSession().user
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ full_name: '', username: '', password: '', role: 'admin', phone: '' })
  const [formError, setFormError] = useState('')

  const load = useCallback(() => {
    api('GET', '/staff')
      .then((r) => setItems(r.items))
      .catch((e) => setError(errorText(t, e)))
  }, [t])

  useEffect(load, [load])

  async function create(e) {
    e.preventDefault()
    setFormError('')
    try {
      const body = { ...form }
      if (!body.phone) delete body.phone
      await api('POST', '/staff', body)
      setForm({ full_name: '', username: '', password: '', role: 'admin', phone: '' })
      load()
    } catch (err) {
      setFormError(errorText(t, err))
    }
  }

  async function patch(id, body) {
    try {
      await api('PATCH', `/staff/${id}`, body)
      load()
    } catch (err) {
      alert(errorText(t, err))
    }
  }

  function resetPassword(u) {
    const pw = prompt(`${t.newPassword}: ${u.full_name}`)
    if (pw) patch(u.id, { password: pw })
  }

  if (error) return <p className="error">{error}</p>
  if (!items) return <p className="muted">{t.loading}</p>

  return (
    <>
      <h1>{t.staff}</h1>
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>{t.name}</th>
              <th>{t.username}</th>
              <th>{t.role}</th>
              <th>{t.status}</th>
              <th>{t.actions}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>{u.full_name}</td>
                <td dir="ltr">{u.username}</td>
                <td>{t.roles[u.role]}</td>
                <td>
                  <span className={`badge ${u.status === 'active' ? 'ok' : 'off'}`}>{t[u.status]}</span>
                </td>
                <td className="nowrap">
                  {u.id !== me.id && (
                    <button onClick={() => patch(u.id, { status: u.status === 'active' ? 'suspended' : 'active' })}>
                      {u.status === 'active' ? t.suspend : t.activate}
                    </button>
                  )}{' '}
                  <button onClick={() => resetPassword(u)}>{t.resetPassword}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{t.addStaff}</h2>
      <form className="card form-grid" onSubmit={create}>
        <label>
          {t.name}
          <input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
        </label>
        <label>
          {t.username}
          <input required dir="ltr" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
        </label>
        <label>
          {t.password}
          <input
            required
            type="password"
            minLength={10}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <label>
          {t.role}
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {t.roles[r]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.phone}
          <input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <div className="form-actions">
          {formError && <p className="error">{formError}</p>}
          <button className="primary">{t.addStaff}</button>
        </div>
      </form>
    </>
  )
}
