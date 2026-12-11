import { Link } from 'react-router-dom'
import { useSession } from '../lib/auth'
import { useI18n } from '../lib/i18n'

export default function Dashboard() {
  const { t } = useI18n()
  const session = useSession()
  const cards = [t.passes, t.payments, t.maintenance]
  return (
    <>
      <h1>
        {t.welcome} {session.user.full_name}
      </h1>
      <p className="muted">{t.dashboardIntro}</p>
      <div className="grid">
        <Link to="/units" className="card tile link-tile">
          <strong>{t.units}</strong>
          <span className="muted small">{t.searchUnits}</span>
        </Link>
        <Link to="/residents" className="card tile link-tile">
          <strong>{t.residents}</strong>
          <span className="muted small">{t.searchResidents}</span>
        </Link>
        {cards.map((c) => (
          <div key={c} className="card tile">
            <strong>{c}</strong>
            <span className="badge">{t.comingSoon}</span>
          </div>
        ))}
      </div>
    </>
  )
}
