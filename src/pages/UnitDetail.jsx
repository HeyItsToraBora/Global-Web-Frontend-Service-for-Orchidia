import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../lib/api'
import { useSession } from '../lib/auth'
import { errorText, useI18n } from '../lib/i18n'
import { canWriteRegistry } from './Units'

const RELATIONS = ['owner', 'spouse', 'child', 'other_family']
const emptyMember = { full_name: '', email: '', phone: '', relation: 'owner' }
const emptyCar = { plate: '', make_model: '', color: '', owner_user_id: '' }

export default function UnitDetailPage() {
  const { id } = useParams()
  const { t } = useI18n()
  const navigate = useNavigate()
  const canWrite = canWriteRegistry(useSession()?.user.role)
  const [unit, setUnit] = useState(null)
  const [error, setError] = useState('')
  const [edit, setEdit] = useState(null)
  const [member, setMember] = useState(emptyMember)
  const [car, setCar] = useState(emptyCar)
  const [msg, setMsg] = useState({})

  const load = useCallback(() => {
    api('GET', `/units/${id}`)
      .then(setUnit)
      .catch((e) => setError(errorText(t, e)))
  }, [id, t])

  useEffect(load, [load])

  async function run(key, fn) {
    setMsg((m) => ({ ...m, [key]: '' }))
    try {
      await fn()
      return true
    } catch (e) {
      setMsg((m) => ({ ...m, [key]: errorText(t, e) }))
      return false
    }
  }

  async function saveUnit(e) {
    e.preventDefault()
    if (!edit) return
    const ok = await run('unit', async () => setUnit(await api('PATCH', `/units/${id}`, { ...edit, model: Number(edit.model) })))
    if (ok) setEdit(null)
  }

  async function addMember(e) {
    e.preventDefault()
    const body = { ...member }
    if (!body.phone) delete body.phone
    const ok = await run('member', async () => {
      const r = await api('POST', `/units/${id}/members`, body)
      setUnit(r.unit)
      if (r.linked_existing) setMsg((m) => ({ ...m, member: t.linkedExisting }))
    })
    if (ok) setMember({ ...emptyMember, relation: 'spouse' })
  }

  async function changeRelation(userId, relation) {
    await run('member', async () => setUnit(await api('PATCH', `/units/${id}/members/${userId}`, { relation })))
  }

  async function removeMember(userId) {
    if (!confirm(t.confirmRemove)) return
    await run('member', () => api('DELETE', `/units/${id}/members/${userId}`))
    load()
  }

  async function addCar(e) {
    e.preventDefault()
    const body = { ...car }
    if (!body.owner_user_id) delete body.owner_user_id
    const ok = await run('car', () => api('POST', `/units/${id}/vehicles`, body))
    if (ok) {
      setCar(emptyCar)
      load()
    }
  }

  async function setDriver(vehicleId, ownerUserId) {
    await run('car', () => api('PATCH', `/vehicles/${vehicleId}`, { owner_user_id: ownerUserId }))
    load()
  }

  async function removeCar(vehicleId) {
    if (!confirm(t.confirmRemove)) return
    await run('car', () => api('DELETE', `/vehicles/${vehicleId}`))
    load()
  }

  async function deleteUnit() {
    if (!confirm(t.confirmRemove)) return
    if (await run('unit', () => api('DELETE', `/units/${id}`))) navigate('/units')
  }

  if (error) return <p className="error">{error}</p>
  if (!unit) return <p className="muted">{t.loading}</p>

  return (
    <>
      <Link to="/units" className="small">
        ← {t.back}
      </Link>
      <div className="page-head">
        <h1>
          {t.unitCode} <span dir="ltr">{unit.code}</span>
        </h1>
        {canWrite && !edit && (
          <button
            onClick={() =>
              setEdit({
                code: unit.code,
                model: String(unit.model),
                unit_type: unit.unit_type,
                building: unit.building,
                floor: unit.floor,
                notes: unit.notes,
              })
            }
          >
            {t.edit}
          </button>
        )}
      </div>

      {/* Unit details */}
      {edit ? (
        <form className="card form-grid" onSubmit={saveUnit}>
          <label>
            {t.unitCode}
            <input required dir="ltr" maxLength={20} value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} />
          </label>
          <label>
            {t.model}
            <select value={edit.model} onChange={(e) => setEdit({ ...edit, model: e.target.value })}>
              {[1, 2, 3].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label>
            {t.unitType}
            <select value={edit.unit_type} onChange={(e) => setEdit({ ...edit, unit_type: e.target.value })}>
              <option value="chalet">{t.types.chalet}</option>
              <option value="rental_flat">{t.types.rental_flat}</option>
            </select>
          </label>
          <label>
            {t.building}
            <input maxLength={50} value={edit.building} onChange={(e) => setEdit({ ...edit, building: e.target.value })} />
          </label>
          <label>
            {t.floor}
            <input maxLength={50} value={edit.floor} onChange={(e) => setEdit({ ...edit, floor: e.target.value })} />
          </label>
          <label className="span-all">
            {t.notes}
            <textarea rows={2} maxLength={2000} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} />
          </label>
          <div className="form-actions">
            {msg.unit && <p className="error">{msg.unit}</p>}
            <button type="button" onClick={() => setEdit(null)}>
              {t.cancel}
            </button>
            <button className="primary">{t.save}</button>
          </div>
        </form>
      ) : (
        <div className="card facts">
          <div>
            <span className="muted small">{t.model}</span>
            <strong>{unit.model}</strong>
          </div>
          <div>
            <span className="muted small">{t.unitType}</span>
            <strong>{t.types[unit.unit_type]}</strong>
          </div>
          <div>
            <span className="muted small">{t.building}</span>
            <strong>{unit.building || t.none}</strong>
          </div>
          <div>
            <span className="muted small">{t.floor}</span>
            <strong>{unit.floor || t.none}</strong>
          </div>
          {unit.notes && (
            <div className="span-all">
              <span className="muted small">{t.notes}</span>
              <span>{unit.notes}</span>
            </div>
          )}
        </div>
      )}

      {/* Members */}
      <h2>{t.members}</h2>
      <div className="card">
        {unit.members.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.name}</th>
                <th>{t.relation}</th>
                <th>{t.email}</th>
                <th>{t.phone}</th>
                <th>{t.status}</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {unit.members.map((m) => (
                <tr key={m.user_id}>
                  <td className="strong">{m.full_name}</td>
                  <td>
                    {canWrite ? (
                      <select value={m.relation} onChange={(e) => changeRelation(m.user_id, e.target.value)}>
                        {RELATIONS.map((r) => (
                          <option key={r} value={r}>
                            {t.relations[r]}
                          </option>
                        ))}
                      </select>
                    ) : (
                      t.relations[m.relation]
                    )}
                  </td>
                  <td dir="ltr">{m.email ?? t.none}</td>
                  <td dir="ltr">{m.phone ?? t.none}</td>
                  <td>
                    <span className={`badge ${m.status === 'active' ? 'ok' : 'off'}`}>{t[m.status]}</span>
                  </td>
                  {canWrite && (
                    <td>
                      <button className="danger" onClick={() => removeMember(m.user_id)}>
                        {t.remove}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {canWrite && (
          <form className="form-grid inline-form" onSubmit={addMember}>
            <label>
              {t.name}
              <input value={member.full_name} onChange={(e) => setMember({ ...member, full_name: e.target.value })} />
            </label>
            <label>
              {t.email}
              <input
                required
                type="email"
                dir="ltr"
                value={member.email}
                onChange={(e) => setMember({ ...member, email: e.target.value })}
              />
            </label>
            <label>
              {t.phone}
              <input dir="ltr" value={member.phone} onChange={(e) => setMember({ ...member, phone: e.target.value })} />
            </label>
            <label>
              {t.relation}
              <select value={member.relation} onChange={(e) => setMember({ ...member, relation: e.target.value })}>
                {RELATIONS.map((r) => (
                  <option key={r} value={r}>
                    {t.relations[r]}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              {msg.member && <p className={msg.member === t.linkedExisting ? 'muted' : 'error'}>{msg.member}</p>}
              <button className="primary">{t.addMember}</button>
            </div>
          </form>
        )}
      </div>

      {/* Cars */}
      <h2>{t.cars}</h2>
      <div className="card">
        {unit.vehicles.length === 0 ? (
          <p className="muted">{t.noResults}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>{t.plate}</th>
                <th>{t.makeModel}</th>
                <th>{t.color}</th>
                <th>{t.driver}</th>
                {canWrite && <th />}
              </tr>
            </thead>
            <tbody>
              {unit.vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="strong plate">{v.plate}</td>
                  <td>{v.make_model || t.none}</td>
                  <td>{v.color || t.none}</td>
                  <td>
                    {canWrite ? (
                      <select value={v.owner_user_id ?? ''} onChange={(e) => setDriver(v.id, e.target.value)}>
                        <option value="">{t.none}</option>
                        {unit.members.map((m) => (
                          <option key={m.user_id} value={m.user_id}>
                            {m.full_name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      (v.owner_name ?? t.none)
                    )}
                  </td>
                  {canWrite && (
                    <td>
                      <button className="danger" onClick={() => removeCar(v.id)}>
                        {t.remove}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {canWrite && (
          <form className="form-grid inline-form" onSubmit={addCar}>
            <label>
              {t.plate}
              <input required maxLength={20} value={car.plate} onChange={(e) => setCar({ ...car, plate: e.target.value })} />
            </label>
            <label>
              {t.makeModel}
              <input maxLength={60} value={car.make_model} onChange={(e) => setCar({ ...car, make_model: e.target.value })} />
            </label>
            <label>
              {t.color}
              <input maxLength={60} value={car.color} onChange={(e) => setCar({ ...car, color: e.target.value })} />
            </label>
            <label>
              {t.driver}
              <select value={car.owner_user_id} onChange={(e) => setCar({ ...car, owner_user_id: e.target.value })}>
                <option value="">{t.none}</option>
                {unit.members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.full_name}
                  </option>
                ))}
              </select>
            </label>
            <div className="form-actions">
              {msg.car && <p className="error">{msg.car}</p>}
              <button className="primary">{t.addCar}</button>
            </div>
          </form>
        )}
      </div>

      {canWrite && unit.members.length === 0 && unit.vehicles.length === 0 && (
        <p>
          <button className="danger" onClick={deleteUnit}>
            {t.deleteUnit}
          </button>
        </p>
      )}
    </>
  )
}
