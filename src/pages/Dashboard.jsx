import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { day, money, num, plain, todayCairo } from '../lib/format'
import { useI18n } from '../lib/i18n'

// The day sheet: what an office manager wants to know when they sit down, in sentences, then the lists behind them.
export default function Dashboard() {
  const { t, lang } = useI18n()
  const session = useSession()
  const [d, setD] = useState(null)
  const f = (n) => num(n, lang)

  useEffect(() => {
    const year = new Date().getFullYear()
    const today = todayCairo()
    const weekOut = todayCairo(7)
    Promise.all([
      api('GET', '/inside'),
      api('GET', `/scans?date=${today}&limit=200`),
      api('GET', `/reports/summary?year=${year}`),
      api('GET', '/invoices?status=overdue'),
      api('GET', '/tenancies'),
    ])
      .then(([inside, scans, summary, overdue, tenancies]) =>
        setD({
          year,
          inside: inside.items.length,
          scans: scans.items,
          refused: scans.items.filter((s) => !s.allowed).length,
          fees: summary.fees,
          overdue: overdue.items,
          ending: tenancies.items.filter((x) => x.status === 'active' && x.ends_on <= weekOut),
        }),
      )
      .catch(() => setD(false))
  }, [])

  const dateLine = new Date().toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    timeZone: 'Africa/Cairo',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="daysheet">
      <header className="daysheet-head">
        <h1>{dateLine}</h1>
        <p className="muted">
          {t.welcome} {session.user.full_name}
        </p>
      </header>

      {d === null && <p className="muted">{t.loading}</p>}
      {d && (
        <>
          <p className="summary">
            {t.daySummaryInside(d.inside, f)} {t.daySummaryGates(d.scans.length, d.refused, f)}{' '}
            {t.daySummaryFees(plain(d.year, lang), d.fees.paid, d.fees.invoices, money(d.fees.outstanding_piasters, lang), f)}
          </p>

          <div className="daysheet-grid">
            <section>
              <div className="section-head">
                <h2>{t.recentGate}</h2>
                <Link to="/access">{t.seeAll}</Link>
              </div>
              {d.scans.length === 0 ? (
                <p className="muted">{t.nothingHere}</p>
              ) : (
                <ul className="plain-list">
                  {d.scans.slice(0, 8).map((s) => (
                    <li key={s.id}>
                      <span className={`dot ${s.allowed ? 'ok' : 'off'}`} />
                      <span className="grow">
                        {s.name || t.kinds.unknown}
                        {!s.allowed && <span className="refusal">{t.reasons[s.reason] ?? s.reason}</span>}
                      </span>
                      <span className="muted small">{s.direction === 'in' ? t.entered : t.left}</span>
                      <time className="muted small">
                        {new Date(s.created_at).toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
                          timeZone: 'Africa/Cairo',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </time>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <div className="section-head">
                <h2>{t.overdueList}</h2>
                <Link to="/payments?status=overdue">{t.seeAll}</Link>
              </div>
              {d.overdue.length === 0 ? (
                <p className="muted">{t.nothingHere}</p>
              ) : (
                <ul className="plain-list">
                  {d.overdue.slice(0, 8).map((x) => (
                    <li key={x.id}>
                      <span className="unit-code" dir="ltr">
                        {x.unit_code}
                      </span>
                      <span className="grow">{x.owners.join('، ') || t.none}</span>
                      <span className="num">
                        {money(x.total_piasters, lang)} {t.egp}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="section-head">
                <h2>{t.endingSoon}</h2>
                <Link to="/access">{t.seeAll}</Link>
              </div>
              {d.ending.length === 0 ? (
                <p className="muted">{t.nothingHere}</p>
              ) : (
                <ul className="plain-list">
                  {d.ending.map((x) => (
                    <li key={x.id}>
                      <span className="unit-code" dir="ltr">
                        {x.unit_code}
                      </span>
                      <span className="grow">{x.name}</span>
                      <span className="muted small">{day(x.ends_on, lang)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  )
}
