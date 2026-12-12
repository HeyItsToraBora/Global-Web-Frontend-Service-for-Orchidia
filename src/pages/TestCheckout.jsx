import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { API_URL } from '../lib/api'
import { money } from '../lib/format'
import { useI18n } from '../lib/i18n'

// Development-only stand-in for Paymob's checkout page. The API refuses it once Paymob keys are set.
export default function TestCheckout() {
  const { id } = useParams()
  const { t, lang } = useI18n()
  const [info, setInfo] = useState(null)
  const [done, setDone] = useState('')
  const [error, setError] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/dev/test-checkout/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setInfo)
      .catch(() => setError(true))
  }, [id])

  async function finish(succeed) {
    const r = await fetch(`${API_URL}/dev/test-checkout/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ succeed }),
    })
    setDone(r.ok && succeed ? 'ok' : 'fail')
  }

  return (
    <div className="login-page">
      <div className="card login-card">
        <h1>{t.testCheckout}</h1>
        <p className="muted small">{t.testCheckoutNote}</p>
        {error && <p className="error">{t.errors.not_found}</p>}
        {info && !done && (
          <>
            <div className="row-line">
              <span>
                {t.feeFor(info.year)}، <span dir="ltr">{info.unit_code}</span>
              </span>
              <strong>
                {money(info.amount_piasters, lang)} {t.egp}
              </strong>
            </div>
            <button className="primary" onClick={() => finish(true)}>
              {t.paySucceed}
            </button>
            <button onClick={() => finish(false)}>{t.payFail}</button>
          </>
        )}
        {done === 'ok' && <p className="tone-ok strong">{t.paidOk}</p>}
        {done === 'fail' && <p className="error">{t.payFailed}</p>}
      </div>
    </div>
  )
}
