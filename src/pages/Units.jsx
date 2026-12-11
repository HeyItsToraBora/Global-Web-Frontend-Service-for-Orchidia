import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'

export const canWriteRegistry = (role) => role === 'super_admin' || role === 'admin'

export default function Units() {
  const { t } = useI18n()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const type = params.get('type') ?? ''
  const page = Number(params.get('page') ?? '1')
  const [search, setSearch] = useState(q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [form, setForm] = useState({ code: '', model: '1', unit_type: 'chalet', building: '', floor: '' })
  const [formError, setFormError] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => {
    const qs = new URLSearchParams({ q, type, page: String(page), page_size: '25' })
    api('GET', `/units?${qs}`)
      .then(setData)
      .catch((e) => setError(errorText(t, e)))
  }, [q, type, page, t])

  function update(next) {
    const p = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p)
  }

  async function create(e) {
    e.preventDefault()
    setFormError('')
    try {
      const u = await api('POST', '/units', { ...form, model: Number(form.model) })
      navigate(`/units/${u.id}`)
    } catch (err) {
      setFormError(errorText(t, err))
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <>
      <div className="page-head">
        <h1>{t.units}</h1>
        {canWrite && (
          <button className="primary" onClick={() => setShowForm((v) => !v)}>
            {t.addUnit}
          </button>
        )}
      </div>

      {showForm && (
        <form className="card form-grid" onSubmit={create}>
          <label>
            {t.unitCode}
            <input
              required
              maxLength={20}
              dir="ltr"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              autoFocus
            />
          </label>
          <label>
            {t.model}
            <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })}>
              {[1, 2, 3].map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.unitType}
            <select value={form.unit_type} onChange={(e) => setForm({ ...form, unit_type: e.target.value })}>
              <option value="chalet">{t.types.chalet}</option>
              <option value="rental_flat">{t.types.rental_flat}</option>
            </select>
          </label>
          <label>
            {t.building}
            <input maxLength={50} value={form.building} onChange={(e) => setForm({ ...form, building: e.target.value })} />
          </label>
          <label>
            {t.floor}
            <input maxLength={50} value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} />
          </label>
          <div className="form-actions">
            {formError && <p className="error">{formError}</p>}
            <button className="primary">{t.addUnit}</button>
          </div>
        </form>
      )}

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: search, page: '' })
        }}
      >
        <input placeholder={t.searchUnits} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={type} onChange={(e) => update({ type: e.target.value, page: '' })}>
          <option value="">{t.allTypes}</option>
          <option value="chalet">{t.types.chalet}</option>
          <option value="rental_flat">{t.types.rental_flat}</option>
        </select>
        <button>{t.search}</button>
      </form>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">{t.loading}</p>}
      {data && (
        <div className="card">
          {data.items.length === 0 ? (
            <p className="muted">{t.noResults}</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t.unitCode}</th>
                  <th>{t.model}</th>
                  <th>{t.unitType}</th>
                  <th>{t.building}</th>
                  <th>{t.owners}</th>
                  <th>{t.membersCount}</th>
                  <th>{t.carsCount}</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((u) => (
                  <tr key={u.id} className="clickable" onClick={() => navigate(`/units/${u.id}`)}>
                    <td dir="ltr" className="strong">
                      <Link to={`/units/${u.id}`}>{u.code}</Link>
                    </td>
                    <td>{u.model}</td>
                    <td>{t.types[u.unit_type]}</td>
                    <td>{u.building || t.none}</td>
                    <td>{u.owners.length ? u.owners.join('، ') : t.none}</td>
                    <td>{u.member_count}</td>
                    <td>{u.vehicle_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {pages > 1 && (
            <div className="pager">
              <button disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                {t.prev}
              </button>
              <span className="muted small">{t.pageOf(page, pages)}</span>
              <button disabled={page >= pages} onClick={() => update({ page: String(page + 1) })}>
                {t.next}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
