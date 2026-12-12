import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { day, money, num } from '../lib/format'
import { errorText, useI18n } from '../lib/i18n'

const thisYear = new Date().getFullYear()

export default function Payments() {
  const { t, lang } = useI18n()
  const role = useSession()?.user.role
  const isAdmin = role === 'super_admin' || role === 'admin'
  const [params, setParams] = useSearchParams()
  const year = Number(params.get('year') ?? thisYear)
  const status = params.get('status') ?? ''
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [items, setItems] = useState(null)
  const [msg, setMsg] = useState('')
  const [paying, setPaying] = useState(null) // invoice being recorded

  const load = useCallback(() => {
    const qs = new URLSearchParams({ year: String(year), status, q: params.get('q') ?? '' })
    api('GET', `/invoices?${qs}`)
      .then((r) => setItems(r.items))
      .catch((e) => setMsg(errorText(t, e)))
  }, [year, status, params, t])
  useEffect(load, [load])

  function update(next) {
    const p = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => (v !== '' && v != null ? p.set(k, v) : p.delete(k)))
    setParams(p)
  }

  async function generate() {
    setMsg('')
    try {
      const r = await api('POST', '/invoices/generate', { year })
      setMsg(t.generated(r.created))
      load()
    } catch (e) {
      setMsg(errorText(t, e))
    }
  }

  async function voidInvoice(id) {
    if (!confirm(t.confirmRemove)) return
    try {
      await api('POST', `/invoices/${id}/void`)
      load()
    } catch (e) {
      setMsg(errorText(t, e))
    }
  }

  const totals = (items ?? []).reduce(
    (a, x) => {
      if (x.status === 'paid') a.paid += x.total_piasters
      if (x.status === 'unpaid') a.unpaid += x.total_piasters
      return a
    },
    { paid: 0, unpaid: 0 },
  )

  return (
    <>
      <div className="page-head">
        <h1>{t.payments}</h1>
        {isAdmin && (
          <button className="primary" onClick={generate}>
            {t.generateInvoices} {year}
          </button>
        )}
      </div>
      {msg && <p className="muted">{msg}</p>}

      <form
        className="toolbar"
        onSubmit={(e) => {
          e.preventDefault()
          update({ q: search })
        }}
      >
        <select value={year} onChange={(e) => update({ year: e.target.value })}>
          {[thisYear + 1, thisYear, thisYear - 1, thisYear - 2, thisYear - 3].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
        <select value={status} onChange={(e) => update({ status: e.target.value })}>
          <option value="">{t.allStatuses}</option>
          {['unpaid', 'overdue', 'paid', 'void'].map((s) => (
            <option key={s} value={s}>
              {t.statuses[s]}
            </option>
          ))}
        </select>
        <input placeholder={t.searchUnits} value={search} onChange={(e) => setSearch(e.target.value)} />
        <button>{t.search}</button>
      </form>

      <div className="stats">
        <div className="card stat">
          <span className="muted small">{t.statuses.paid}</span>
          <strong>
            {money(totals.paid, lang)} {t.egp}
          </strong>
        </div>
        <div className="card stat">
          <span className="muted small">{t.statuses.unpaid}</span>
          <strong>
            {money(totals.unpaid, lang)} {t.egp}
          </strong>
        </div>
      </div>

      {paying && <RecordPayment invoice={paying} onClose={() => setPaying(null)} onDone={load} />}

      <div className="card">
        {!items ? (
          <p className="muted">{t.loading}</p>
        ) : items.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.unitCode}</th>
                <th>{t.owners}</th>
                <th>{t.amount}</th>
                <th>{t.fine}</th>
                <th>{t.total}</th>
                <th>{t.dueOn}</th>
                <th>{t.status}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x.id}>
                  <td dir="ltr" className="strong">
                    {x.unit_code}
                  </td>
                  <td>{x.owners.join('، ') || t.none}</td>
                  <td>{money(x.amount_piasters, lang)}</td>
                  <td>{x.fine_piasters ? money(x.fine_piasters, lang) : t.none}</td>
                  <td className="strong">{money(x.total_piasters, lang)}</td>
                  <td className="nowrap">{day(x.due_on, lang)}</td>
                  <td>
                    {x.status === 'paid' ? (
                      <span className="badge ok">
                        {t.statuses.paid}، {t.methods[x.method]}
                      </span>
                    ) : x.overdue ? (
                      <span className="badge off">{t.statuses.overdue}</span>
                    ) : (
                      <span className="badge">{t.statuses[x.status]}</span>
                    )}
                  </td>
                  <td className="nowrap">
                    {x.status === 'unpaid' && <button onClick={() => setPaying(x)}>{t.recordPayment}</button>}{' '}
                    {x.status === 'unpaid' && isAdmin && (
                      <button className="danger" onClick={() => voidInvoice(x.id)}>
                        {t.void}
                      </button>
                    )}
                    {x.payment_id && (
                      <Link to={`/receipts/${x.payment_id}`}>
                        {t.receipt} {num(x.receipt_no, lang)}
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}

function RecordPayment({ invoice, onClose, onDone }) {
  const { t, lang } = useI18n()
  const [form, setForm] = useState({ method: 'cash', reference: '', waive_fine: false })
  const [error, setError] = useState('')
  const total = invoice.amount_piasters + (form.waive_fine ? 0 : invoice.fine_piasters)

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      await api('POST', `/invoices/${invoice.id}/payments`, form)
      onDone()
      onClose()
    } catch (err) {
      setError(errorText(t, err))
    }
  }

  return (
    <form className="card form-grid highlight" onSubmit={submit}>
      <div className="span-all">
        <strong>
          {t.recordPayment}: {t.feeFor(invoice.year)}، <span dir="ltr">{invoice.unit_code}</span>
        </strong>
      </div>
      <label>
        {t.method}
        <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
          <option value="cash">{t.methods.cash}</option>
          <option value="bank_transfer">{t.methods.bank_transfer}</option>
        </select>
      </label>
      <label>
        {t.reference}
        <input
          required={form.method === 'bank_transfer'}
          dir="ltr"
          value={form.reference}
          onChange={(e) => setForm({ ...form, reference: e.target.value })}
        />
      </label>
      {invoice.fine_piasters > 0 && (
        <label className="inline-check">
          <input type="checkbox" checked={form.waive_fine} onChange={(e) => setForm({ ...form, waive_fine: e.target.checked })} />
          {t.waiveFine} ({money(invoice.fine_piasters, lang)} {t.egp})
        </label>
      )}
      <div className="form-actions">
        {error && <p className="error">{error}</p>}
        <strong>
          {t.total}: {money(total, lang)} {t.egp}
        </strong>
        <button type="button" onClick={onClose}>
          {t.cancel}
        </button>
        <button className="primary">{t.recordPayment}</button>
      </div>
    </form>
  )
}
