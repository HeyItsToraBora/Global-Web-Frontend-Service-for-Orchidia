import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'
import { canWriteRegistry } from './Units'

export default function Residents() {
  const { t } = useI18n()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const page = Number(params.get('page') ?? '1')
  const [search, setSearch] = useState(q)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const qs = new URLSearchParams({ q, page: String(page), page_size: '25' })
    api('GET', `/residents?${qs}`)
      .then(setData)
      .catch((e) => setError(errorText(t, e)))
  }, [q, page, t, reload])

  async function toggle(r) {
    try {
      await api('PATCH', `/residents/${r.id}`, { status: r.status === 'active' ? 'suspended' : 'active' })
      setReload((n) => n + 1)
    } catch (e) {
      alert(errorText(t, e))
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1

  return (
    <>
      <h1>{t.residents}</h1>
      <p className="muted small">{t.suspendedNote}</p>
      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault()
          setParams(search ? { q: search } : {})
        }}
      >
        <input placeholder={t.searchResidents} value={search} onChange={(e) => setSearch(e.target.value)} />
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
                  <th>{t.name}</th>
                  <th>{t.role}</th>
                  <th>{t.email}</th>
                  <th>{t.phone}</th>
                  <th>{t.units}</th>
                  <th>{t.status}</th>
                  {canWrite && <th />}
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="strong">{r.full_name}</td>
                    <td>{t.roles[r.role]}</td>
                    <td dir="ltr">{r.email ?? t.none}</td>
                    <td dir="ltr">{r.phone ?? t.none}</td>
                    <td dir="ltr">{r.units.join(', ') || t.none}</td>
                    <td>
                      <span className={`badge ${r.status === 'active' ? 'ok' : 'off'}`}>{t[r.status]}</span>
                    </td>
                    {canWrite && (
                      <td>
                        <button onClick={() => toggle(r)}>{r.status === 'active' ? t.suspend : t.activate}</button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {pages > 1 && (
            <div className="pager">
              <button disabled={page <= 1} onClick={() => setParams({ q, page: String(page - 1) })}>
                {t.prev}
              </button>
              <span className="muted small">{t.pageOf(page, pages)}</span>
              <button disabled={page >= pages} onClick={() => setParams({ q, page: String(page + 1) })}>
                {t.next}
              </button>
            </div>
          )}
        </div>
      )}
    </>
  )
}
