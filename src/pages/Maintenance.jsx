import { useCallback, useEffect, useState } from 'react'
import { api, apiUpload, openFile } from '../lib/api'
import { useSession } from '../lib/auth'
import { day, money, todayCairo } from '../lib/format'
import { errorText, useI18n } from '../lib/i18n'
import { canWriteRegistry } from './Units'

const CATEGORIES = ['electricity', 'water', 'plumbing', 'cleaning', 'landscaping', 'security', 'other']
const thisYear = new Date().getFullYear()

export default function Maintenance() {
  const { t, lang } = useI18n()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const [year, setYear] = useState(thisYear)
  const [category, setCategory] = useState('')
  const [data, setData] = useState(null)
  const empty = { category: 'electricity', title: '', description: '', cost: '', job_date: todayCairo(), contractor: '' }
  const [form, setForm] = useState(empty)
  const [showForm, setShowForm] = useState(false)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(() => {
    api('GET', `/maintenance?year=${year}&category=${category}`)
      .then(setData)
      .catch((e) => setMsg(errorText(t, e)))
  }, [year, category, t])
  useEffect(load, [load])

  async function add(e) {
    e.preventDefault()
    setMsg('')
    const cost = Math.round(Number(form.cost || 0) * 100)
    if (!Number.isFinite(cost) || cost < 0) return setMsg(t.errors.validation_failed)
    try {
      const { cost: _c, ...rest } = form
      await api('POST', '/maintenance', { ...rest, cost_piasters: cost })
      setForm(empty)
      setShowForm(false)
      load()
    } catch (err) {
      setMsg(errorText(t, err))
    }
  }

  async function upload(jobId, file) {
    if (!file) return
    setBusy(jobId)
    setMsg('')
    try {
      await apiUpload(`/maintenance/${jobId}/attachments`, file)
      load()
    } catch (err) {
      setMsg(errorText(t, err))
    } finally {
      setBusy('')
    }
  }

  async function removeJob(id) {
    if (!confirm(t.confirmRemove)) return
    await api('DELETE', `/maintenance/${id}`)
    load()
  }

  async function removeFile(id) {
    if (!confirm(t.confirmRemove)) return
    await api('DELETE', `/attachments/${id}`)
    load()
  }

  return (
    <>
      <div className="page-head">
        <h1>{t.maintenance}</h1>
        {canWrite && (
          <button className="primary" onClick={() => setShowForm((v) => !v)}>
            {t.addJob}
          </button>
        )}
      </div>

      {showForm && (
        <form className="card form-grid" onSubmit={add}>
          <label>
            {t.category}
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {t.categories[c]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.title}
            <input required maxLength={200} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </label>
          <label>
            {t.cost}
            <input inputMode="decimal" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} />
          </label>
          <label>
            {t.date}
            <input required type="date" value={form.job_date} onChange={(e) => setForm({ ...form, job_date: e.target.value })} />
          </label>
          <label>
            {t.contractor}
            <input value={form.contractor} onChange={(e) => setForm({ ...form, contractor: e.target.value })} />
          </label>
          <label className="span-all">
            {t.description}
            <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <div className="form-actions">
            <button className="primary">{t.addJob}</button>
          </div>
        </form>
      )}

      <div className="toolbar">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {[thisYear, thisYear - 1, thisYear - 2].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t.allCategories}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t.categories[c]}
            </option>
          ))}
        </select>
        {data && (
          <span className="toolbar-note">
            {t.totalCost}:{' '}
            <strong>
              {money(data.total_cost_piasters, lang)} {t.egp}
            </strong>
          </span>
        )}
      </div>
      {msg && <p className="error">{msg}</p>}

      <div className="card">
        {!data ? (
          <p className="muted">{t.loading}</p>
        ) : data.items.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.date}</th>
                <th>{t.category}</th>
                <th>{t.title}</th>
                <th>{t.contractor}</th>
                <th>{t.cost}</th>
                <th>{t.documents}</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {data.items.map((j) => (
                <tr key={j.id}>
                  <td className="nowrap">{day(j.job_date, lang)}</td>
                  <td>
                    <span className="badge">{t.categories[j.category]}</span>
                  </td>
                  <td>
                    <span className="strong">{j.title}</span>
                    {j.description && <div className="muted small">{j.description}</div>}
                  </td>
                  <td>{j.contractor || t.none}</td>
                  <td className="strong">{money(j.cost_piasters, lang)}</td>
                  <td>
                    {j.attachments.map((a) => (
                      <div key={a.id} className="file-line">
                        <button className="link" onClick={() => openFile(`/attachments/${a.id}`)}>
                          {a.file_name}
                        </button>
                        {canWrite && (
                          <button className="link danger-link" onClick={() => removeFile(a.id)} title={t.remove}>
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    {canWrite && (
                      <label className="upload">
                        <input
                          type="file"
                          accept="application/pdf,image/jpeg,image/png,image/webp"
                          onChange={(e) => upload(j.id, e.target.files[0])}
                          disabled={busy === j.id}
                        />
                        <span>{busy === j.id ? t.uploading : t.upload}</span>
                      </label>
                    )}
                  </td>
                  {canWrite && (
                    <td>
                      <button className="danger" onClick={() => removeJob(j.id)}>
                        {t.remove}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
