import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { dateTime, money, num } from '../lib/format'
import { errorText, useI18n } from '../lib/i18n'

// Printable payment receipt. "Print" uses the browser's print dialog (save as PDF works too).
export default function Receipt() {
  const { id } = useParams()
  const { t, lang } = useI18n()
  const [r, setR] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    api('GET', `/payments/${id}`)
      .then(setR)
      .catch((e) => setError(errorText(t, e)))
  }, [id, t])

  if (error) return <p className="error">{error}</p>
  if (!r) return <p className="muted">{t.loading}</p>

  return (
    <>
      <div className="no-print page-head">
        <Link to="/payments" className="small">
          {t.back}
        </Link>
        <button className="primary" onClick={() => window.print()}>
          {t.print}
        </button>
      </div>
      <div className="card receipt">
        <div className="receipt-head">
          <div className="wordmark">
            <span className="wordmark-name">{r.village_name}</span>
            <span className="wordmark-sub">{t.receipt}</span>
          </div>
          <div>
            <span className="muted small">{t.receiptNo}</span>
            <div className="big-number">{num(r.receipt_no, lang)}</div>
          </div>
        </div>
        <table>
          <tbody>
            <tr>
              <th>{t.paidAt}</th>
              <td>{dateTime(r.paid_at, lang)}</td>
            </tr>
            <tr>
              <th>{t.receivedFrom}</th>
              <td>{r.paid_by ?? r.owners.join('، ')}</td>
            </tr>
            <tr>
              <th>{t.unitCode}</th>
              <td dir="ltr">{r.unit_code}</td>
            </tr>
            <tr>
              <th>{t.description}</th>
              <td>{t.feeFor(r.year)}</td>
            </tr>
            <tr>
              <th>{t.amount}</th>
              <td>
                {money(r.amount_piasters - r.fine_piasters, lang)} {t.egp}
              </td>
            </tr>
            {r.fine_piasters > 0 && (
              <tr>
                <th>{t.fine}</th>
                <td>
                  {money(r.fine_piasters, lang)} {t.egp}
                </td>
              </tr>
            )}
            <tr>
              <th>{t.total}</th>
              <td className="strong big">
                {money(r.amount_piasters, lang)} {t.egp}
              </td>
            </tr>
            <tr>
              <th>{t.method}</th>
              <td>
                {t.methods[r.method]} {r.reference && <span dir="ltr">({r.reference})</span>}
              </td>
            </tr>
            {r.recorded_by && (
              <tr>
                <th>{t.recordedBy}</th>
                <td>{r.recorded_by}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}
