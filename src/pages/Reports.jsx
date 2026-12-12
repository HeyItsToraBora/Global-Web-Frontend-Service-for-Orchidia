import { useEffect, useState } from 'react'
import { api, download } from '../lib/api'
import { money } from '../lib/format'
import { errorText, useI18n } from '../lib/i18n'

const thisYear = new Date().getFullYear()

// Yearly budget view: fees collected vs maintenance spent, by month, plus the registers to download.
export default function Reports() {
  const { t, lang } = useI18n()
  const [year, setYear] = useState(thisYear)
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setR(null)
    api('GET', `/reports/summary?year=${year}`)
      .then(setR)
      .catch((e) => setError(errorText(t, e)))
  }, [year, t])

  const max = r ? Math.max(1, ...r.months.map((m) => Math.max(m.income_piasters, m.expenses_piasters))) : 1
  const cats = r ? Object.entries(r.expenses_by_category).sort((a, b) => b[1] - a[1]) : []

  return (
    <>
      <div className="page-head">
        <h1>{t.reports}</h1>
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} style={{ width: 'auto' }}>
          {[thisYear, thisYear - 1, thisYear - 2, thisYear - 3].map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      {!r ? (
        <p className="muted">{t.loading}</p>
      ) : (
        <>
          <div className="stats">
            <Stat label={t.income} value={r.income_piasters} tone="ok" />
            <Stat label={t.expenses} value={r.expenses_piasters} tone="off" />
            <Stat label={t.net} value={r.net_piasters} tone={r.net_piasters >= 0 ? 'ok' : 'off'} />
            <Stat label={t.outstanding} value={r.fees.outstanding_piasters} note={t.invoicesPaid(r.fees.paid, r.fees.invoices)} />
          </div>

          <div className="card">
            <div className="card-head">
              <h2>{t.byMonth}</h2>
              <span className="legend">
                <i className="sw ok" /> {t.income} <i className="sw off" /> {t.expenses}
              </span>
            </div>
            <div className="bars">
              {r.months.map((m) => (
                <div key={m.month} className="bar-col" title={`${money(m.income_piasters, lang)} / ${money(m.expenses_piasters, lang)}`}>
                  <div className="bar-pair">
                    <div className="bar ok" style={{ height: `${(m.income_piasters / max) * 100}%` }} />
                    <div className="bar off" style={{ height: `${(m.expenses_piasters / max) * 100}%` }} />
                  </div>
                  <span className="muted small">{t.months[m.month - 1]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="split">
            <div className="card">
              <h2>{t.byCategory}</h2>
              {cats.length === 0 ? (
                <p className="muted">{t.noResults}</p>
              ) : (
                cats.map(([c, v]) => (
                  <div key={c} className="row-line">
                    <span>{t.categories[c]}</span>
                    <strong>
                      {money(v, lang)} {t.egp}
                    </strong>
                  </div>
                ))
              )}
            </div>
            <div className="card downloads">
              <button onClick={() => download(`/reports/payments.csv?year=${year}`, `payments-${year}.csv`)}>{t.downloadPayments}</button>
              <button onClick={() => download(`/reports/maintenance.csv?year=${year}`, `maintenance-${year}.csv`)}>
                {t.downloadMaintenance}
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}

function Stat({ label, value, tone, note }) {
  const { t, lang } = useI18n()
  return (
    <div className="card stat">
      <span className="muted small">{label}</span>
      <strong className={tone ? `tone-${tone}` : ''}>
        {money(value, lang)} {t.egp}
      </strong>
      {note && <span className="muted small">{note}</span>}
    </div>
  )
}
