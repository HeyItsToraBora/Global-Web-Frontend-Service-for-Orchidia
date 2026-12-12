import { useCallback, useEffect, useRef, useState } from 'react'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { dateTime, day, num, todayCairo } from '../lib/format'
import { errorText, useI18n } from '../lib/i18n'
import { canWriteRegistry } from './Units'

const POLL_MS = 5000

export default function Access() {
  const { t } = useI18n()
  const [tab, setTab] = useState('log')
  return (
    <>
      <h1>{t.access}</h1>
      <div className="tabs">
        {[
          ['log', t.liveLog],
          ['tenants', t.tenants],
          ['invitations', t.invitations],
        ].map(([k, label]) => (
          <button key={k} className={tab === k ? 'tab active' : 'tab'} onClick={() => setTab(k)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 'log' && <LiveLog />}
      {tab === 'tenants' && <Tenants />}
      {tab === 'invitations' && <Invitations />}
    </>
  )
}

function LiveLog() {
  const { t, lang } = useI18n()
  const [rows, setRows] = useState([])
  const [inside, setInside] = useState(null)
  const [error, setError] = useState('')
  const lastId = useRef(0)
  const inFlight = useRef(false)

  const poll = useCallback(async () => {
    if (inFlight.current) return // never run two polls at once
    inFlight.current = true
    try {
      const [fresh, ins] = await Promise.all([api('GET', `/scans?after=${lastId.current}&limit=100`), api('GET', '/inside')])
      if (fresh.items.length) {
        lastId.current = Math.max(lastId.current, fresh.items[0].id)
        setRows((old) => {
          const seen = new Set(old.map((r) => r.id))
          return [...fresh.items.filter((r) => !seen.has(r.id)), ...old].slice(0, 200)
        })
      }
      setInside(ins.items)
      setError('')
    } catch (e) {
      setError(errorText(t, e))
    } finally {
      inFlight.current = false
    }
  }, [t])

  useEffect(() => {
    poll()
    const id = setInterval(poll, POLL_MS)
    return () => clearInterval(id)
  }, [poll])

  return (
    <div className="split">
      <div className="card">
        <div className="card-head">
          <h2>{t.liveLog}</h2>
          <span className="badge ok">{t.live}</span>
        </div>
        {error && <p className="error">{error}</p>}
        {rows.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.time}</th>
                <th>{t.gate}</th>
                <th>{t.person}</th>
                <th>{t.units}</th>
                <th>{t.result}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="nowrap small">{dateTime(r.created_at, lang)}</td>
                  <td className="nowrap">
                    {t.gate} {num(r.gate_id, lang)}
                    <div className="muted small">{r.direction === 'in' ? t.entered : t.left}</div>
                  </td>
                  <td>
                    <span className="strong">{r.name || t.kinds.unknown}</span>
                    <div className="muted small">
                      {t.kinds[r.kind] ?? r.kind}
                      {r.note ? `، ${r.note}` : ''}
                    </div>
                  </td>
                  <td dir="ltr">{r.units}</td>
                  <td>
                    {r.allowed ? (
                      <span className="badge ok">{t.allowed}</span>
                    ) : (
                      <span className="badge off">
                        {t.refused}: {t.reasons[r.reason] ?? r.reason}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <div className="card">
        <div className="card-head">
          <h2>{t.insideNow}</h2>
          <span className="big-number">{inside ? num(inside.length, lang) : '…'}</span>
        </div>
        {inside?.map((r) => (
          <div key={r.id} className="row-line">
            <span>
              <span className="strong">{r.name}</span> <span className="muted small">{t.kinds[r.kind]}</span>
            </span>
            <span className="muted small">{dateTime(r.created_at, lang)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function Tenants() {
  const { t, lang } = useI18n()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const [all, setAll] = useState(false)
  const [items, setItems] = useState(null)
  const [units, setUnits] = useState([])
  const empty = { unit_id: '', full_name: '', email: '', phone: '', starts_on: todayCairo(), ends_on: todayCairo(7), notes: '' }
  const [form, setForm] = useState(empty)
  const [msg, setMsg] = useState('')

  const load = useCallback(() => {
    api('GET', `/tenancies${all ? '?status=all' : ''}`).then((r) => setItems(r.items))
  }, [all])
  useEffect(load, [load])
  useEffect(() => {
    api('GET', '/units?page_size=100').then((r) => setUnits(r.items))
  }, [])

  async function add(e) {
    e.preventDefault()
    setMsg('')
    const body = { ...form }
    if (!body.phone) delete body.phone
    try {
      await api('POST', '/tenancies', body)
      setForm(empty)
      load()
    } catch (err) {
      setMsg(errorText(t, err))
    }
  }

  async function revoke(id) {
    if (!confirm(t.confirmRemove)) return
    await api('DELETE', `/tenancies/${id}`)
    load()
  }

  return (
    <>
      <div className="card">
        <div className="card-head">
          <h2>{t.tenants}</h2>
          <label className="inline-check">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t.showAll}
          </label>
        </div>
        {!items ? (
          <p className="muted">{t.loading}</p>
        ) : items.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.name}</th>
                <th>{t.unitCode}</th>
                <th>{t.startsOn}</th>
                <th>{t.endsOn}</th>
                <th>{t.status}</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id}>
                  <td>
                    <span className="strong">{x.name}</span>
                    <div className="muted small" dir="ltr">
                      {x.email}
                    </div>
                  </td>
                  <td dir="ltr">{x.unit_code}</td>
                  <td>{day(x.starts_on, lang)}</td>
                  <td>{day(x.ends_on, lang)}</td>
                  <td>
                    <span className={`badge ${x.status === 'active' ? 'ok' : x.status === 'upcoming' ? '' : 'off'}`}>{t.statuses[x.status]}</span>
                  </td>
                  {canWrite && (
                    <td>
                      {x.status !== 'revoked' && x.status !== 'ended' && (
                        <button className="danger" onClick={() => revoke(x.id)}>
                          {t.revoke}
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {canWrite && (
        <>
          <h2>{t.addTenant}</h2>
          <form className="card form-grid" onSubmit={add}>
            <label>
              {t.unitCode}
              <select required value={form.unit_id} onChange={(e) => setForm({ ...form, unit_id: e.target.value })}>
                <option value="" />
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.code}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.name}
              <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </label>
            <label>
              {t.email}
              <input required type="email" dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </label>
            <label>
              {t.phone}
              <input dir="ltr" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </label>
            <label>
              {t.startsOn}
              <input required type="date" value={form.starts_on} onChange={(e) => setForm({ ...form, starts_on: e.target.value })} />
            </label>
            <label>
              {t.endsOn}
              <input required type="date" value={form.ends_on} onChange={(e) => setForm({ ...form, ends_on: e.target.value })} />
            </label>
            <label className="span-all">
              {t.notes}
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </label>
            <div className="form-actions">
              {msg && <p className="error">{msg}</p>}
              <button className="primary">{t.addTenant}</button>
            </div>
          </form>
        </>
      )}
    </>
  )
}

function Invitations() {
  const { t, lang } = useI18n()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const [all, setAll] = useState(false)
  const [items, setItems] = useState(null)

  const load = useCallback(() => {
    api('GET', `/invitations${all ? '?status=all' : ''}`).then((r) => setItems(r.items))
  }, [all])
  useEffect(load, [load])

  async function revoke(id) {
    if (!confirm(t.confirmRemove)) return
    await api('DELETE', `/invitations/${id}`)
    load()
  }

  return (
    <div className="card">
      <div className="card-head">
        <h2>{t.invitations}</h2>
        <label className="inline-check">
          <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t.showAll}
        </label>
      </div>
      {!items ? (
        <p className="muted">{t.loading}</p>
      ) : items.length === 0 ? (
        <p className="muted">{t.noResults}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>{t.guest}</th>
              <th>{t.host}</th>
              <th>{t.unitCode}</th>
              <th>{t.startsOn}</th>
              <th>{t.endsOn}</th>
              <th>{t.status}</th>
              {canWrite && <th />}
            </tr>
          </thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.id}>
                <td>
                  <span className="strong">{x.guest_name}</span>
                  {x.guest_phone && (
                    <div className="muted small" dir="ltr">
                      {x.guest_phone}
                    </div>
                  )}
                </td>
                <td>{x.host_name}</td>
                <td dir="ltr">{x.unit_code}</td>
                <td>{day(x.starts_on, lang)}</td>
                <td>{day(x.ends_on, lang)}</td>
                <td>
                  <span className={`badge ${x.status === 'active' ? 'ok' : x.status === 'upcoming' ? '' : 'off'}`}>{t.statuses[x.status]}</span>
                </td>
                {canWrite && (
                  <td>
                    {(x.status === 'active' || x.status === 'upcoming') && (
                      <button className="danger" onClick={() => revoke(x.id)}>
                        {t.revoke}
                      </button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
