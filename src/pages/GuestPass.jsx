import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { API_URL } from '../lib/api'
import { day } from '../lib/format'
import { useI18n } from '../lib/i18n'

// Public page a guest opens from the link their host shared. No sign-in.
export default function GuestPass() {
  const { token } = useParams()
  const { t, lang, toggle } = useI18n()
  const [pass, setPass] = useState(null)
  const [svg, setSvg] = useState('')
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    fetch(`${API_URL}/public/guest-pass/${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(async (p) => {
        setPass(p)
        setSvg(await QRCode.toString(p.qr, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' }))
      })
      .catch(() => setMissing(true))
  }, [token])

  return (
    <div className="login-page">
      <div className="card login-card guest-pass">
        <button type="button" className="link lang" onClick={toggle}>
          {t.language}
        </button>
        <div className="wordmark">
          <span className="wordmark-name">{t.appName}</span>
          <span className="wordmark-sub">{t.guestPassTitle}</span>
        </div>
        {missing && <p className="error">{t.passNotValid}</p>}
        {pass && (
          <>
            <h2 className="center">{pass.guest_name}</h2>
            {pass.status === 'active' ? (
              <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
            ) : (
              <p className="error center">
                {t.passNotValid} ({t.statuses[pass.status]})
              </p>
            )}
            <p className="center strong">{t.guestPassHint}</p>
            <p className="center muted">
              {t.invitedBy} {pass.host_name}، {t.unitLabel} <span dir="ltr">{pass.unit_code}</span>
            </p>
            <p className="center muted small">{t.validFromTo(day(pass.starts_on, lang), day(pass.ends_on, lang))}</p>
          </>
        )}
      </div>
    </div>
  )
}
