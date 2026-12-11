import { useEffect, useState } from 'react'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'

// Money settings are stored in piasters and edited in EGP.
const isMoney = (key) => key.endsWith('_piasters')

export default function Settings() {
  const { t } = useI18n()
  const canEdit = useSession().user.role === 'super_admin'
  const [items, setItems] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [msg, setMsg] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    api('GET', '/settings')
      .then((r) => {
        setItems(r.items)
        setDrafts(Object.fromEntries(r.items.map((s) => [s.key, toDraft(s)])))
      })
      .catch((e) => setError(errorText(t, e)))
  }, [t])

  async function save(s) {
    const d = drafts[s.key]
    let value = d
    if (typeof s.value === 'number') {
      const n = Number(d)
      if (!Number.isFinite(n) || n < 0) {
        setMsg((m) => ({ ...m, [s.key]: t.errors.validation_failed }))
        return
      }
      value = isMoney(s.key) ? Math.round(n * 100) : n
    }
    try {
      await api('PUT', `/settings/${s.key}`, { value })
      setItems((list) => list.map((x) => (x.key === s.key ? { ...x, value: value } : x)))
      setMsg((m) => ({ ...m, [s.key]: t.saved }))
    } catch (e) {
      setMsg((m) => ({ ...m, [s.key]: errorText(t, e) }))
    }
  }

  if (error) return <p className="error">{error}</p>
  if (!items) return <p className="muted">{t.loading}</p>

  return (
    <>
      <h1>{t.settings}</h1>
      {!canEdit && <p className="muted">{t.readOnly}</p>}
      <div className="card">
        <table>
          <thead>
            <tr>
              <th>{t.key}</th>
              <th>{t.value}</th>
              {canEdit && <th />}
            </tr>
          </thead>
          <tbody>
            {items.map((s) => (
              <tr key={s.key}>
                <td>
                  {t.settingLabels[s.key] ?? s.key}
                  <div className="muted small">{s.description}</div>
                </td>
                <td>
                  {typeof s.value === 'boolean' ? (
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={Boolean(drafts[s.key])}
                      onChange={(e) => setDrafts({ ...drafts, [s.key]: e.target.checked })}
                    />
                  ) : (
                    <input
                      disabled={!canEdit}
                      inputMode={typeof s.value === 'number' ? 'decimal' : 'text'}
                      value={String(drafts[s.key] ?? '')}
                      onChange={(e) => setDrafts({ ...drafts, [s.key]: e.target.value })}
                    />
                  )}
                </td>
                {canEdit && (
                  <td className="nowrap">
                    <button onClick={() => save(s)}>{t.save}</button> <span className="muted small">{msg[s.key]}</span>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}

function toDraft(s) {
  if (typeof s.value === 'boolean') return s.value
  if (typeof s.value === 'number') return String(isMoney(s.key) ? s.value / 100 : s.value)
  return s.value
}
