import { NavLink, Outlet } from 'react-router-dom'
import { logout } from '../lib/api'
import { useSession } from '../lib/auth'
import { useI18n } from '../lib/i18n'

export default function Layout() {
  const { t, toggle } = useI18n()
  const session = useSession()
  const isSuper = session.user.role === 'super_admin'

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="wordmark">
          <span className="wordmark-name">{t.appName}</span>
          <span className="wordmark-sub">{t.adminPortal}</span>
        </div>
        <nav>
          <NavLink to="/" end>
            {t.dashboard}
          </NavLink>
          <NavLink to="/units">{t.units}</NavLink>
          <NavLink to="/residents">{t.residents}</NavLink>
          <NavLink to="/access">{t.access}</NavLink>
          <NavLink to="/payments">{t.payments}</NavLink>
          <NavLink to="/maintenance">{t.maintenance}</NavLink>
          <NavLink to="/reports">{t.reports}</NavLink>
          <NavLink to="/settings">{t.settings}</NavLink>
          {isSuper && <NavLink to="/staff">{t.staff}</NavLink>}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{session.user.full_name}</strong>
            <span>{t.roles[session.user.role]}</span>
          </div>
          <button className="link" onClick={toggle}>
            {t.language}
          </button>
          <button className="link" onClick={() => logout()}>
            {t.signOut}
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
