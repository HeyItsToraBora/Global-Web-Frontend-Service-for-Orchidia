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
        <div className="brand">
          <span className="brand-mark">✿</span>
          <div>
            <strong>{t.appName}</strong>
            <div className="muted small">{t.adminPortal}</div>
          </div>
        </div>
        <nav>
          <NavLink to="/" end>
            {t.dashboard}
          </NavLink>
          <NavLink to="/units">{t.units}</NavLink>
          <NavLink to="/residents">{t.residents}</NavLink>
          <span className="nav-disabled">
            {t.passes} · {t.comingSoon}
          </span>
          <span className="nav-disabled">
            {t.payments} · {t.comingSoon}
          </span>
          <span className="nav-disabled">
            {t.maintenance} · {t.comingSoon}
          </span>
          <NavLink to="/settings">{t.settings}</NavLink>
          {isSuper && <NavLink to="/staff">{t.staff}</NavLink>}
        </nav>
        <div className="sidebar-foot">
          <div>
            <strong>{session.user.full_name}</strong>
            <div className="muted small">{t.roles[session.user.role]}</div>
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
