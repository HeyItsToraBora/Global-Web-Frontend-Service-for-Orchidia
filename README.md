# Global-Web-Frontend-Service-for-Orchidia

The admin portal for the Orchidia village app, built with React 19 and Vite, in plain JavaScript (no TypeScript). It's in Arabic (RTL) by default and has an English toggle.

## Run locally

```bash
cp .env.example .env     # VITE_API_URL points at the Go API
npm install
npm run dev              # http://localhost:5173
```

You sign in with a staff account. Create the first one on the backend with `orchidia create-admin`.

## Who can use it

| Role | Access |
| --- | --- |
| `super_admin` | Everything, including Staff and editing Settings |
| `admin` | Units, people and cars (add, edit, remove); read-only Settings |
| `accountant` | Read-only Units, Residents, access and Settings; records cash and bank payments; reports |
| `guard` | Not allowed here; guards use the mobile app |

## Layout

```
src/lib/api.js       fetch wrapper, session storage, one-at-a-time token refresh
src/lib/auth.jsx     session context
src/lib/i18n.jsx     Arabic/English strings, RTL switch
src/components/      Layout (sidebar shell)
src/pages/           Login, Dashboard, Units, UnitDetail, Residents, Access (gate log, inside now,
                     tenants, invitations), Payments, Receipt, Maintenance, Reports, Settings, Staff,
                     GuestPass (public /g/<token>), TestCheckout (development only)
```

Money settings (`*_piasters`) are edited in EGP and sent to the API in piasters.
