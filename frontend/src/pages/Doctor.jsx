import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useParams, Navigate } from 'react-router-dom'
import { Phone, Mail, FileText, List, Plus, DollarSign, CalendarDays, BarChart3, Search, Clock, UserPlus, Info, Pencil, Trash2, MessageCircle, Star, Eye, EyeOff, CheckCircle2, ChevronRight, User, Lock, Bot, Activity, Stethoscope, X } from 'lucide-react'
import { useStore } from '../store'
import { PageHeader } from '../components/Layouts'
import { SmallBox, Modal, ToothIcon, Stars, Face, AzList, useMore, Skeleton } from '../components/ui'
import ToothChart, { ToothLegend, UPPER, LOWER } from '../components/ToothChart'
import { dayMonth, shortDate, initials, mondayOf, addDays, monthName } from '../utils'
import { money, Highlight } from './Staff'

export function DoctorOnly({ children }) {
  const { user } = useStore()
  return user?.role === 'doctor' ? children : <Navigate to="/staff" replace />
}

/* ---------------- Patient Files list ---------------- */
export function PatientFiles() {
  const { patients, treatments } = useStore()
  const [q, setQ] = useState('')
  const list = patients.filter((p) => (p.name + p.phone).toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  const owes = (id) => treatments.filter((t) => t.patientId === id && !t.paid && !t.noCharge && t.price > 0).reduce((s, t) => s + Number(t.price), 0)
  const stats = [
    ['Patients', FileText, useCountUp(patients.length), ''],
    ['With treatments', Activity, useCountUp(patients.filter((p) => treatments.some((t) => t.patientId === p.id)).length), ''],
    ['Treatments', Stethoscope, useCountUp(treatments.length), ''],
    ['Still to pay', DollarSign, useCountUp(patients.reduce((s, p) => s + owes(p.id), 0)), 'money'],
  ]
  return (
    <>
      <PageHeader title="Patient Files" />
      <div className="ap-stats mb-4">
        {stats.map(([label, Icon, n, kind], i) => (
          <div key={label} className={`ap-stat ${kind === 'money' ? 'cancelled' : ''}`} style={{ '--d': `${i * 0.08}s` }}>
            <span className="ap-stat-ic"><Icon size={18} /></span>
            <b>{kind === 'money' ? money(Math.round(n)) : Math.round(n)}</b><span>{label}</span>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="card-header">
          <div className="ap-search"><Search size={15} /><input className="form-control form-control-sm" placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <span className="ms-auto small text-muted fw-normal">{list.length} file{list.length === 1 ? '' : 's'}</span>
        </div>
        <div className="card-body">
          <AzList items={list} resetKey={q} empty={q ? 'No patient found' : 'No patients yet. Patients appear here after they register or the secretary adds them.'} render={(p, i) => {
            const ts = treatments.filter((t) => t.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date))
            const due = owes(p.id)
            return (
              <Link key={p.id} to={`/staff/files/${p.id}`} className="pf-row" style={{ '--d': `${Math.min(i, 10) * 0.05}s` }}>
                <div className="ap-who">
                  <Face p={p} />
                  <span style={{ minWidth: 0 }}><span className="d-block fw-bold text-truncate"><Highlight text={p.name} q={q} /></span><span className="d-block small text-muted"><Highlight text={p.phone || ''} q={q} /></span></span>
                </div>
                <span className={`pf-chip ${ts.length ? '' : 'empty'}`}><Stethoscope size={14} /> {ts.length} treatment{ts.length === 1 ? '' : 's'}</span>
                <span className="pf-visit"><CalendarDays size={14} /> {ts[0] ? shortDate(ts[0].date) : 'No visit yet'}</span>
                <span className={`pf-due ${due ? 'owes' : ts.length ? 'ok' : 'none'}`}>{due ? `${money(due)} to pay` : ts.length ? 'All paid' : 'Nothing due'}</span>
                <span className="pf-open">Open file <ChevronRight size={16} /></span>
              </Link>
            )
          }} />
        </div>
      </div>
    </>
  )
}

/* ---------------- Patient File ---------------- */
// kind: 'finding' = what the doctor sees on a tooth, no price, not sent to Payments
//       'tooth'   = treatment on one tooth, changes its colour, has a price
//       'mouth'   = treatment for the whole mouth, no tooth number, has a price
// cond: the tooth condition saved (gives the tooth its colour in the chart)
const PROCS = {
  'Decay found': { kind: 'finding', cond: 'decay' },
  Healthy: { kind: 'finding', cond: 'checked' },
  Filling: { kind: 'tooth', cond: 'filled' },
  'Root canal': { kind: 'tooth', cond: 'rootcanal' },
  Crown: { kind: 'tooth', cond: 'crown' },
  Implant: { kind: 'tooth', cond: 'implant' },
  Veneer: { kind: 'tooth', cond: 'veneer' },
  Bridge: { kind: 'tooth', cond: 'bridge' },
  Extraction: { kind: 'tooth', cond: 'extracted' },
  'Check-up': { kind: 'mouth' },
  Cleaning: { kind: 'mouth' },
  Whitening: { kind: 'mouth' },
  Braces: { kind: 'mouth' },
  'Braces adjustment': { kind: 'mouth' },
  'Braces removed': { kind: 'mouth' },
}
const ARCH = { upper: 'Upper teeth', lower: 'Lower teeth', both: 'Upper and lower' }
const GROUPS = [
  ['Tooth finding (no charge)', ['Decay found', 'Healthy']],
  ['Tooth treatment', ['Filling', 'Root canal', 'Crown', 'Veneer', 'Bridge', 'Implant', 'Extraction']],
  ['Whole mouth', ['Check-up', 'Cleaning', 'Whitening', 'Braces', 'Braces adjustment', 'Braces removed']],
]

export function PatientFile() {
  const { id } = useParams()
  const { patientOf, treatments, addTreatment, saveNotes } = useStore()
  const p = patientOf(Number(id))
  const [sel, setSel] = useState(16)
  const [f, setF] = useState({ procedure: 'Decay found', notes: '', price: '', arch: 'both' })
  const [msg, setMsg] = useState(null)
  const [editNotes, setEditNotes] = useState(false)
  const [notes, setNotes] = useState(p?.notes || '')
  const [onlyTooth, setOnlyTooth] = useState(null)
  const [open, setOpen] = useState({})
  const [zoom, setZoom] = useState(false) // صورة المريض مكبّرة أو لأ
  useEffect(() => { // زر الهروب بيسكّر الصورة المكبّرة
    const esc = (e) => e.key === 'Escape' && setZoom(false)
    window.addEventListener('keydown', esc); return () => window.removeEventListener('keydown', esc)
  }, [])
  if (!p) return <PageHeader title="Patient not found" />

  const mine = treatments.filter((t) => t.patientId === p.id).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  // tooth colour = condition of the latest treatment on that tooth
  const cond = {}
  ;[...mine].reverse().forEach((t) => { if (t.tooth) cond[t.tooth] = t.condition })
  const [n1, ...rest] = (p.notes || '').split('\n')

  const kind = PROCS[f.procedure].kind
  // history: optionally only one tooth, grouped by visit date (newest first)
  const shown = onlyTooth ? mine.filter((t) => t.tooth === onlyTooth) : mine
  const visits = Object.entries(shown.reduce((g, t) => { (g[t.date] = g[t.date] || []).push(t); return g }, {}))
  // braces: the latest "Braces (...)" or "Braces removed" decides what the chart shows
  const lastBraces = mine.find((t) => t.procedure.startsWith('Braces (') || t.procedure === 'Braces removed')
  const braces = lastBraces && lastBraces.procedure !== 'Braces removed' ? lastBraces : null
  const bracesArch = braces ? braces.procedure.slice(8, -1) : null
  const whitened = mine.some((t) => t.procedure === 'Whitening')
  // a decay finding is "treated" when a later record exists on the same tooth
  const treatedBy = (t) => {
    if (t.condition !== 'decay') return null
    return [...mine].reverse().find((x) => x.tooth === t.tooth && x.id !== t.id && (x.date > t.date || (x.date === t.date && x.id > t.id)) && x.condition !== 'decay') || null
  }
  const save = async (e) => {
    e.preventDefault()
    const { cond: condition } = PROCS[f.procedure]
    const tooth = kind === 'mouth' ? null : sel
    if (kind === 'finding') {
      const r = await addTreatment({ patientId: p.id, tooth, procedure: f.procedure, condition, notes: f.notes, price: 0, noCharge: true, paid: true })
      if (r.error) return setMsg(['danger', r.error])
      setMsg(['success', `Saved: tooth ${sel} is now marked "${f.procedure === 'Healthy' ? 'healthy' : 'decay'}". No charge.`])
    } else {
      if (f.price === '' || Number(f.price) < 0) return setMsg(['danger', 'Please write the price'])
      const procedure = f.procedure === 'Braces' ? `Braces (${f.arch})` : f.procedure
      const r = await addTreatment({ patientId: p.id, tooth, procedure, condition: condition || null, notes: f.notes, price: Number(f.price) })
      if (r.error) return setMsg(['danger', r.error])
      setMsg(['success', `Saved. $${f.price} was sent to the secretary's Payments page.`])
    }
    setF({ ...f, notes: '', price: '' })
  }
  return (
    <>
      <PageHeader title="Patient File" crumb={<><Link to="/staff">Home</Link><ChevronRight size={14} className="crumb-sep" /><Link to="/staff/files">Patient Files</Link><ChevronRight size={14} className="crumb-sep" /><span className="crumb-now">{p.name}</span></>} />
      <div className="row">
        <div className="col-lg-6">
          <div className="card card-outline-primary">
            <div className="card-body">
              <div className="d-flex align-items-center gap-3 mb-3">
                {p.photo
                  ? <button type="button" className="pf-photo-btn" onClick={() => setZoom(true)} title="View photo"><Face p={p} className="avatar-sm" style={{ width: 54, height: 54 }} /></button>
                  : <Face p={p} className="avatar-sm" style={{ width: 54, height: 54, fontSize: '1.1rem' }} />}
                {zoom && p.photo && createPortal(
                  <div className="pz-back" onClick={() => setZoom(false)}>
                    <figure className="pz-box" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="pz-x" onClick={() => setZoom(false)} aria-label="Close"><X size={18} /></button>
                      <img src={p.photo} alt={p.name} />
                      <figcaption><b>{p.name}</b><span>{p.phone}</span></figcaption>
                    </figure>
                  </div>, document.body)}
                <div><div className="fw-bold fs-5">{p.name}</div><div className="text-muted small">{p.age ? `Age ${p.age} · ${p.gender}` : 'New patient'}</div></div>
              </div>
              <div className="mb-1"><Phone size={15} className="me-2 text-muted" />{p.phone}</div>
              <div className="mb-2"><Mail size={15} className="me-2 text-muted" />{p.email || '—'}</div>
              <div className="small text-muted">Patient since {p.since}</div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><FileText size={17} /> Medical Notes <span className="badge bg-warning text-dark ms-auto rounded-pill">Doctor only</span></div>
            <div className="card-body">
              {editNotes ? <>
                <textarea className="form-control mb-2" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                <button className="btn btn-sm btn-success me-2" onClick={async () => { const r = await saveNotes(p.id, notes); if (r.error) return alert(r.error); setEditNotes(false) }}>Save</button>
                <button className="btn btn-sm btn-secondary" onClick={() => setEditNotes(false)}>Cancel</button>
              </> : <>
                {p.notes ? <><div className="fw-bold">{n1}</div><div className="text-muted small">{rest.join(' ')}</div></> : <div className="text-muted">No notes yet.</div>}
                <button className="btn btn-link btn-sm px-0" onClick={() => setEditNotes(true)}><Pencil size={13} /> Edit notes</button>
              </>}
            </div>
          </div>
          <div className="card">
            <div className="card-header flex-wrap"><List size={17} /> Treatment History
              <div className="hist-filter ms-auto" role="group" aria-label="Show history for">
                <button type="button" className={onlyTooth ? '' : 'on'} onClick={() => setOnlyTooth(null)}>All teeth</button>
                <button type="button" className={onlyTooth ? 'on' : ''} onClick={() => setOnlyTooth(sel)}>Tooth {onlyTooth || sel}</button>
              </div>
            </div>
            <div className="hist-box">
              {visits.length === 0 && <div className="text-muted text-center py-4 small">{onlyTooth ? `Nothing recorded on tooth ${onlyTooth} yet.` : 'No treatments yet'}</div>}
              {visits.map(([date, rows], vi) => {
                const total = rows.filter((t) => !t.noCharge).reduce((sum, t) => sum + t.price, 0)
                const isOpen = open[date] ?? (vi === 0 || !!onlyTooth)
                return (
                  <div key={date} className={`visit-group ${isOpen ? 'open' : ''}`}>
                    <button type="button" className="visit-head" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [date]: !isOpen }))}>
                      <ChevronRight size={16} className="chev" />
                      <span className="fw-bold">{dayMonth(date)}</span>
                      <span className="text-muted small">{rows.length} {rows.length === 1 ? 'item' : 'items'}</span>
                      <span className="ms-auto fw-bold">{total ? money(total) : <span className="text-muted small fw-normal">No charge</span>}</span>
                    </button>
                    {isOpen && rows.map((t) => (
                      <div key={t.id} className="visit-row">
                        <span className="vr-tooth">{t.tooth ? <button type="button" className="tooth-chip" title={`Show only tooth ${t.tooth}`} onClick={() => { setSel(t.tooth); setOnlyTooth(t.tooth) }}>{t.tooth}</button> : <span className="text-muted small">Whole mouth</span>}</span>
                        <span className="vr-proc">{(() => {
                          const fix = treatedBy(t)
                          if (t.condition === 'decay') return fix
                            ? <><s className="text-muted">{t.procedure}</s> <span className="tag-ok"><CheckCircle2 size={12} /> Treated: {fix.procedure}, {dayMonth(fix.date)}</span></>
                            : <>{t.procedure} {cond[t.tooth] === 'decay' && <span className="tag-bad">Needs treatment</span>}</>
                          return t.procedure
                        })()}{t.notes && <span className="d-block small text-muted" style={{ whiteSpace: 'pre-line' }}>{t.notes}</span>}</span>
                        <span className="vr-price">{t.noCharge ? <span className="text-muted small">No charge</span> : money(t.price)}</span>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card">
            <div className="card-header"><ToothIcon size={17} /> Tooth Chart</div>
            <div className="card-body">
              {(braces || whitened) && <div className="d-flex flex-wrap gap-2 mb-2">
                {braces && <span className="braces-tag">Braces ({bracesArch}) since {dayMonth(braces.date)}</span>}
                {whitened && <span className="white-tag">✦ Whitened</span>}
              </div>}
              <ToothChart conditions={cond} selected={sel} onSelect={(n) => { setSel(n); if (onlyTooth) setOnlyTooth(n) }} braces={bracesArch} whitened={whitened} />
              <div className="small fw-600 my-2">Selected: tooth {sel}{cond[sel] && <span className="text-muted fw-normal"> ({ { checked: 'healthy', rootcanal: 'root canal' }[cond[sel]] || cond[sel] })</span>}</div>
              <ToothLegend />
            </div>
          </div>
          <div className="card">
            <div className="card-header bg-success"><Plus size={17} /> Add Treatment</div>
            <form className="card-body" onSubmit={save}>
              <label className="form-label small fw-600">Procedure</label>
              <select className="form-select mb-3" value={f.procedure} onChange={(e) => { setF({ ...f, procedure: e.target.value }); setMsg(null) }}>
                {GROUPS.map(([g, items]) => <optgroup key={g} label={g}>{items.map((x) => <option key={x}>{x}</option>)}</optgroup>)}
              </select>
              <label className="form-label small fw-600">{f.procedure === 'Braces' ? 'Which teeth' : 'Tooth number'}</label>
              {f.procedure === 'Braces'
                ? <select className="form-select mb-3" value={f.arch} onChange={(e) => setF({ ...f, arch: e.target.value })} aria-label="Which teeth get braces">
                    {Object.entries(ARCH).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                : kind === 'mouth'
                ? <div className="form-control mb-3 text-muted bg-light">Whole mouth</div>
                : <select className="form-select mb-3" value={sel} onChange={(e) => setSel(Number(e.target.value))}>
                    {[...UPPER, ...LOWER].sort((a, b) => a - b).map((n) => <option key={n}>{n}</option>)}
                  </select>}
              <label className="form-label small fw-600">Notes</label>
              <textarea className="form-control mb-3 notes-box" rows={2} placeholder="Write notes about this treatment (you can write several lines)" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
              {kind === 'finding'
                ? null
                : <>
                  <label className="form-label small fw-600">Price ($) – set by the doctor</label>
                  <div className="input-group mb-3">
                    <input type="number" min="0" className="form-control border-warning" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} />
                    <span className="input-group-text border-warning bg-transparent"><DollarSign size={15} /></span>
                  </div>
                </>}
              {msg && <div className={`alert alert-${msg[0]} py-2 small`}>{msg[1]}</div>}
              <button className="btn btn-success w-100">{kind === 'finding' ? 'Save on Tooth Chart' : 'Save Treatment'}</button>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- Income ---------------- */
export function Income() {
  const { treatments, patientOf, TODAY } = useStore()
  const [period, setPeriod] = useState('month')
  const paid = treatments.filter((t) => t.paid && t.price > 0)
  const mon = mondayOf(TODAY)
  const RANGES = {
    today: [(d) => d === TODAY, 'Today'],
    week: [(d) => d >= mon && d <= addDays(mon, 6), 'This week'],
    month: [(d) => d.slice(0, 7) === TODAY.slice(0, 7), `This month (${monthName(Number(TODAY.slice(5, 7)) - 1)})`],
    year: [(d) => d.slice(0, 4) === TODAY.slice(0, 4), `This year (${TODAY.slice(0, 4)})`],
  }
  const sum = (key) => paid.filter((t) => RANGES[key][0](t.date)).reduce((s, t) => s + t.price, 0)
  const third = period === 'year' ? 'year' : 'month'
  // last 6 months, ending this month
  const y0 = Number(TODAY.slice(0, 4)), m0 = Number(TODAY.slice(5, 7)) - 1
  const monthlyIncome = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(y0, m0 - 5 + i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    return { m: monthName(d.getMonth()).slice(0, 3), v: paid.filter((t) => t.date.slice(0, 7) === key).reduce((s, t) => s + t.price, 0) }
  })
  const top6 = Math.max(...monthlyIncome.map((x) => x.v))
  const max = top6 <= 0 ? 100 : Math.ceil(top6 / 100) * 100
  const byT = {}
  // all braces payments (fitting + monthly adjustments) are counted together as "Braces"
  paid.filter((t) => RANGES[period][0](t.date)).forEach((t) => { const k = t.procedure.startsWith('Braces') ? 'Braces' : t.procedure; byT[k] = (byT[k] || 0) + t.price })
  const bt = Object.entries(byT).map(([name, v]) => ({ name, v })).sort((a, b) => b.v - a.v)
  const top = Math.max(1, ...bt.map((b) => b.v))
  const latest = [...paid].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id).slice(0, 6)
  const colors = ['bg-primary', 'bg-success', 'bg-warning', 'bg-info', 'bg-danger', 'bg-secondary']
  return (
    <>
      <PageHeader title="Income Report" right={
        <select className="form-select" style={{ width: 170 }} value={period} onChange={(e) => setPeriod(e.target.value)}>
          <option value="today">Today</option><option value="week">This week</option><option value="month">This month</option><option value="year">This year</option>
        </select>} />
      <div className="row">
        <div className="col-md-4"><SmallBox value={money(sum('today'))} label="Income today" color="success" icon={DollarSign} onClick={() => setPeriod('today')} /></div>
        <div className="col-md-4"><SmallBox value={money(sum('week'))} label="This week" color="primary" icon={CalendarDays} onClick={() => setPeriod('week')} /></div>
        <div className="col-md-4"><SmallBox value={money(sum(third))} label={RANGES[third][1]} color="warning" icon={BarChart3} onClick={() => setPeriod(third)} /></div>
      </div>
      <div className="row">
        <div className="col-lg-8">
          <div className="card">
            <div className="card-header"><BarChart3 size={17} /> Monthly income (last 6 months)</div>
            <div className="card-body d-flex gap-2">
              <div className="d-flex flex-column justify-content-between small text-muted text-end" style={{ height: 220 }}>
                {[1, 2 / 3, 1 / 3, 0].map((f) => <span key={f}>${Math.round(max * f)}</span>)}
              </div>
              <div className="flex-grow-1">
                <div className="bars">
                  {monthlyIncome.map((x, i) => (
                    <div className="b" key={x.m}><span className="v">${x.v}</span><div className={`bar ${i === monthlyIncome.length - 1 ? 'cur' : ''}`} style={{ height: `${(x.v / max) * 88}%` }} /></div>
                  ))}
                </div>
                <div className="d-flex gap-2 small text-muted" style={{ gap: '6%' }}>{monthlyIncome.map((x) => <span key={x.m} className="flex-fill text-center">{x.m}</span>)}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card">
            <div className="card-header"><ToothIcon size={17} /> By treatment <span className="ms-auto small text-muted fw-normal">{RANGES[period][1]}</span></div>
            <div className="card-body">
              {bt.length === 0 && <div className="text-muted small">No paid treatments in this period.</div>}
              {bt.map((b, i) => (
                <div key={b.name} className="mb-3">
                  <div className="d-flex justify-content-between small fw-600"><span>{b.name}</span><span>${b.v}</span></div>
                  <div className="progress" style={{ height: 8 }}><div className={`progress-bar ${colors[i % colors.length]}`} style={{ width: `${(b.v / top) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><List size={17} /> Latest payments</div>
        <div className="card-body p-2 table-responsive">
          <table className="table table-striped mb-0">
            <thead><tr><th>Date</th><th>Patient</th><th>Treatment</th><th>Price</th></tr></thead>
            <tbody>{latest.map((t) => <tr key={t.id}><td>{shortDate(t.date)}</td><td>{patientOf(t.patientId).name}</td><td>{t.procedure}</td><td className="fw-bold">{money(t.price)}</td></tr>)}
              {latest.length === 0 && <tr><td colSpan={4} className="text-center text-muted py-4">No payments yet</td></tr>}</tbody>
          </table>
        </div>
      </div>
    </>
  )
}

/* ---------------- Working Hours ---------------- */
// Counts from the old number to the new one in about half a second
function useCountUp(value) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const from = shown, start = performance.now()
    let raf
    const step = (t) => {
      const k = Math.min(1, (t - start) / 600)
      setShown(from + (value - from) * (1 - Math.pow(1 - k, 3)))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return shown
}

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) // "09:30" -> 570
const ampm = (t) => { const h = Number(t.slice(0, 2)); return `${h % 12 || 12}:${t.slice(3, 5)} ${h < 12 ? 'AM' : 'PM'}` }

export function WorkingHours() {
  const { workingHours, saveWorkingHours, nowTime } = useStore()
  const [rows, setRows] = useState(workingHours)
  const [msg, setMsg] = useState(null)
  const [saved, setSaved] = useState(false) // the Save button shows "Saved" for 2 seconds
  useEffect(() => setRows(workingHours), [workingHours]) // show the hours loaded from the server
  const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const today = names[new Date().getDay()]
  const now = nowTime()
  const save = async () => {
    const r = await saveWorkingHours(rows)
    setMsg(r.error ? ['danger', r.error] : ['success', 'Saved. Patients can now book only in these hours.'])
    if (!r.error) { setSaved(true); setTimeout(() => setSaved(false), 2000) }
  }
  const set = (i, patch) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  // Numbers for the right side (they change as soon as the doctor edits a day)
  const valid = (r) => r.open && toMin(r.to) > toMin(r.from)
  const openDays = rows.filter(valid).length
  const weekHours = rows.filter(valid).reduce((sum, r) => sum + (toMin(r.to) - toMin(r.from)) / 60, 0)
  const days = useCountUp(openDays)
  const hours = useCountUp(weekHours)
  let next = 'Closed all week', nextLabel = 'Next opening'
  for (let k = 0; k < 7; k++) {
    const name = names[(new Date().getDay() + k) % 7]
    const r = rows.find((x) => x.day === name)
    if (!r || !valid(r)) continue
    if (k === 0 && now >= r.from && now < r.to) { next = `Until ${ampm(r.to)}`; nextLabel = 'Open now'; break }
    if (k === 0 && now >= r.to) continue
    next = `${k === 0 ? 'Today' : name.slice(0, 3)} ${ampm(r.from)}`; break
  }
  const startMin = Math.min(8 * 60, ...rows.filter(valid).map((r) => toMin(r.from)))
  const endMin = Math.max(20 * 60, ...rows.filter(valid).map((r) => toMin(r.to)))
  const pct = (m) => ((m - startMin) / (endMin - startMin)) * 100

  return (
    <>
      <PageHeader title="Working Hours" />
      <div className="row g-4">
        <div className="col-xl-7">
          <div className="card h-100">
            <div className="card-header"><Clock size={17} /> Clinic working hours</div>
            <div className="card-body">
              {rows.map((r, i) => {
                const isToday = r.day === today
                const openNow = r.open && now >= r.from && now < r.to
                return (
                  <div key={r.day} className={`wh-row d-flex align-items-center gap-3 py-2 border-bottom flex-wrap ${isToday ? 'is-today' : ''}`} style={{ '--d': `${i * 0.07}s` }}>
                    <div className="form-check form-switch mb-0" style={{ width: 150 }}>
                      <input className="form-check-input" type="checkbox" id={r.day} checked={r.open} onChange={(e) => set(i, { open: e.target.checked })} />
                      <label className="form-check-label fw-600" htmlFor={r.day}>{r.day}</label>
                    </div>
                    {r.open ? <span className="wh-times d-flex align-items-center gap-3">
                      <input type="time" step="1800" className="form-control form-control-sm" style={{ width: 120 }} value={r.from} onChange={(e) => set(i, { from: e.target.value })} />
                      <span className="text-muted">to</span>
                      <input type="time" step="1800" className="form-control form-control-sm" style={{ width: 120 }} value={r.to} onChange={(e) => set(i, { to: e.target.value })} />
                    </span> : <span className="badge bg-danger wh-closed">Closed</span>}
                    {isToday && <span className={`wh-now ${openNow ? 'on' : 'off'}`}><span className="dot" /> {openNow ? 'Open now' : 'Closed now'}</span>}
                  </div>
                )
              })}
              {msg && <div className={`alert alert-${msg[0]} py-2 small mt-3 mb-0`}>{msg[1]}</div>}
              <button className={`btn btn-primary mt-3 ${saved ? 'btn-saved' : ''}`} onClick={save}>
                {saved ? <><CheckCircle2 size={16} /> Saved</> : 'Save Working Hours'}
              </button>
            </div>
          </div>
        </div>
        <div className="col-xl-5 d-flex flex-column gap-4">
          <div className="wh-stats">
            <div className="wh-stat" style={{ '--d': '.1s' }}><CalendarDays size={18} /><b>{Math.round(days)}</b><span>Open days</span></div>
            <div className="wh-stat" style={{ '--d': '.2s' }}><Clock size={18} /><b>{Number.isInteger(weekHours) ? Math.round(hours) : hours.toFixed(1)}</b><span>Hours per week</span></div>
            <div className="wh-stat" style={{ '--d': '.3s' }}><ChevronRight size={18} /><b className="small-b">{next}</b><span>{nextLabel}</span></div>
          </div>
          <div className="card flex-grow-1">
            <div className="card-header"><BarChart3 size={17} /> Week at a glance</div>
            <div className="card-body">
              {rows.map((r, i) => (
                <div key={r.day} className={`wh-bar-row ${r.day === today ? 'is-today' : ''}`} style={{ '--d': `${0.15 + i * 0.07}s` }}>
                  <span className="wh-bar-day">{r.day.slice(0, 3)}</span>
                  <div className="wh-track">
                    {valid(r)
                      ? <div className="wh-fill" style={{ left: `${pct(toMin(r.from))}%`, width: `${pct(toMin(r.to)) - pct(toMin(r.from))}%` }} title={`${ampm(r.from)} – ${ampm(r.to)}`} />
                      : <span className="wh-off">Closed</span>}
                  </div>
                </div>
              ))}
              <div className="wh-scale"><span>{ampm(`${String(Math.floor(startMin / 60)).padStart(2, '0')}:00`)}</span><span>{ampm(`${String(Math.floor(endMin / 60)).padStart(2, '0')}:00`)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- Secretary account ---------------- */
export function Secretary() {
  const { users, createSecretary, loadSecretaries, updateSecretary, deleteSecretary } = useStore()
  const [edit, setEdit] = useState(null) // the secretary being edited
  const [del, setDel] = useState(null) // the secretary to delete
  const [mErr, setMErr] = useState('') // error inside the window
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [msg, setMsg] = useState(null)
  const [showPw, setShowPw] = useState(false)
  const [fresh, setFresh] = useState('') // email of the account just created (its card glows)
  const secs = users.filter((u) => u.role === 'secretary')
  // password strength: 0-4 points
  const pw = f.password
  const score = (pw.length >= 6) + (pw.length >= 10) + /\d/.test(pw) + /[A-Z]|[^A-Za-z0-9]/.test(pw)
  const strength = !pw ? null : score <= 1 ? ['weak', 'Weak'] : score <= 2 ? ['good', 'Good'] : ['strong', 'Strong']
  useEffect(() => { loadSecretaries() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (e) => {
    e.preventDefault()
    if (!f.name || !f.email || f.password.length < 6) return setMsg(['danger', 'Fill all fields (password at least 6 characters)'])
    const r = await createSecretary(f)
    if (r.error) return setMsg(['danger', r.error])
    setMsg(['success', `Account created for ${f.name}.`]); setFresh(f.email.trim().toLowerCase()); setF({ name: '', email: '', password: '' })
    setTimeout(() => setFresh(''), 2500)
  }
  return (
    <>
      <PageHeader title="Secretary" />
      <div className="row">
        <div className="col-lg-6">
          <div className="card">
            <div className="card-header bg-success"><UserPlus size={17} /> Secretary Account</div>
            <form className="card-body" onSubmit={save}>
              <label className="form-label small fw-600">Full name</label>
              <div className="icon-field mb-3"><User size={16} /><input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
              <label className="form-label small fw-600">Email</label>
              <div className="icon-field mb-3"><Mail size={16} /><input type="email" className="form-control" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
              <label className="form-label small fw-600">Password</label>
              <div className="icon-field"><Lock size={16} /><input type={showPw ? 'text' : 'password'} className="form-control" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
                <button type="button" className="pw-eye" onClick={() => setShowPw(!showPw)} aria-label={showPw ? 'Hide password' : 'Show password'}>{showPw ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
              <div className={`pw-meter mb-3 ${strength ? strength[0] : ''}`}><span /><small>{strength ? strength[1] : 'At least 6 characters'}</small></div>
              {msg && <div className={`alert alert-${msg[0]} py-2 small`}>{msg[1]}</div>}
              <button className="btn btn-success w-100">Create Account</button>
            </form>
          </div>
        </div>
        <div className="col-lg-6">
          <div className="card">
            <div className="card-header">Current accounts</div>
            {/* بطاقة لكل سكرتيرة: صورتها أو أوّل حرفين، والاسم والإيميل، وكبستين */}
            <div className="card-body sec-cards">{secs.map((s) => (
              <div key={s.id} className={`sec28-card ${fresh === s.email.toLowerCase() ? 'is-fresh' : ''}`}>
                <div className="sec28-band" />
                <span className="sec28-av">{s.photo ? <img src={s.photo} alt="" /> : initials(s.name)}</span>
                <b className="sec28-name">{s.name}</b>
                <span className="sec28-mail">{s.email}</span>
                <span className="sec-active"><span className="dot" /> Active</span>
                <div className="sec28-actions">
                  <button type="button" onClick={() => { setMErr(''); setEdit({ id: s.id, name: s.name, email: s.email, password: '' }) }}><Pencil size={15} /> Edit</button>
                  <button type="button" className="del" onClick={() => { setMErr(''); setDel(s) }}><Trash2 size={15} /> Delete</button>
                </div>
              </div>))}
              {secs.length === 0 && <div className="text-center text-muted small py-4">No secretary account yet.</div>}</div>
          </div>
        </div>
      </div>
      {edit && (
        <Modal title="Edit secretary account" onClose={() => setEdit(null)} footer={<>
          <button className="btn btn-light" onClick={() => setEdit(null)}>Cancel</button>
          <button className="btn btn-primary" onClick={async () => {
            if (!edit.name || !edit.email) return setMErr('Please fill in the name and email')
            if (edit.password && edit.password.length < 6) return setMErr('Password must be at least 6 characters')
            const r = await updateSecretary(edit.id, edit)
            if (r.error) return setMErr(r.error)
            setEdit(null); setMsg(['success', `Account updated for ${edit.name}.`])
          }}>Save</button>
        </>}>
          <label className="form-label small fw-600">Full name</label>
          <input className="form-control mb-3" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          <label className="form-label small fw-600">Email</label>
          <input type="email" className="form-control mb-3" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} />
          <label className="form-label small fw-600">New password</label>
          <input type="password" className="form-control mb-1" placeholder="Leave empty to keep the old password" value={edit.password} onChange={(e) => setEdit({ ...edit, password: e.target.value })} />
          {mErr && <div className="alert alert-danger py-2 small mt-3 mb-0">{mErr}</div>}
        </Modal>
      )}
      {del && (
        <Modal title="Delete secretary account" onClose={() => setDel(null)} footer={<>
          <button className="btn btn-light" onClick={() => setDel(null)}>Cancel</button>
          <button className="btn btn-danger" onClick={async () => {
            const r = await deleteSecretary(del.id)
            if (r.error) return setMErr(r.error)
            setDel(null); setMsg(['success', `${del.name}'s account was deleted.`])
          }}>Delete</button>
        </>}>
          <p className="mb-0">Delete <b>{del.name}</b>? She will not be able to log in anymore.</p>
          {mErr && <div className="alert alert-danger py-2 small mt-3 mb-0">{mErr}</div>}
        </Modal>
      )}
    </>
  )
}

/* ---------------- Chatbot questions ---------------- */
// صفحة أسئلة الشات: بتزيدي السؤال فوق اللائحة مباشرة، وكل سؤال إلو كبسة إظهار/تخبية، وفي بحث
export function ChatbotQuestions() {
  const { faqs, saveFaq, deleteFaq } = useStore()
  const empty = { question: '', answer: '', link: '', visible: true }
  const [f, setF] = useState(empty) // السؤال يلّي عم ينكتب (جديد أو تعديل)
  const [showLink, setShowLink] = useState(false)
  const [del, setDel] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [q, setQ] = useState('') // البحث
  const [tab, setTab] = useState('all') // all أو visible أو hidden
  const [more, setMore] = useState(false) // منبيّن أوّل ٥ بس
  useEffect(() => setMore(false), [q, tab])

  const save = async (e) => {
    e?.preventDefault()
    setMsg(''); setErr('')
    if (!f.question.trim() || !f.answer.trim()) return setErr('Write the question and the answer')
    const r = await saveFaq(f)
    if (r.error) return setErr(r.error) // الخطأ من السيرفر
    setMsg(f.id ? 'Question updated.' : 'Question added — patients can see it now in the chat.')
    setF(empty); setShowLink(false)
  }
  // كبسة الإظهار/التخبية: منحفظ نفس السؤال مع visible معكوس
  const toggle = async (item) => {
    const r = await saveFaq({ ...item, visible: !item.visible })
    if (r.error) alert(r.error)
  }
  const edit = (item) => { setF(item); setShowLink(!!item.link); setMsg(''); setErr(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  const shown = faqs.filter((x) => x.visible).length
  const text = q.trim().toLowerCase()
  // الجديد فوق، وبعدين الفلتر والبحث
  const list = [...faqs].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0))
    .filter((x) => (tab === 'all' ? true : tab === 'visible' ? x.visible : !x.visible))
    .filter((x) => !text || x.question.toLowerCase().includes(text) || x.answer.toLowerCase().includes(text))
  const view = more || text ? list : list.slice(0, 5)

  return (
    <>
      <PageHeader title="Chatbot Questions" />
      <div className="cb-top">
        <div className="cb-tabs">
          {[['all', `All ${faqs.length}`], ['visible', `Visible ${shown}`], ['hidden', `Hidden ${faqs.length - shown}`]].map(([k, label]) => (
            <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
        <label className="cb-search"><Search size={16} /><input placeholder="Search questions" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      </div>

      <div className="cb-panel">
        {/* السؤال الجديد (أو التعديل) فوق اللائحة */}
        <form className={`cb-new ${f.id ? 'editing' : ''}`} onSubmit={save}>
          <div className="cb-new-q">
            <span className="cb-plus">{f.id ? <Pencil size={15} /> : <Plus size={17} />}</span>
            <input placeholder={f.id ? 'Edit the question' : 'Write a new question…'} value={f.question} onChange={(e) => setF({ ...f, question: e.target.value })} />
          </div>
          <textarea rows={2} placeholder="Write the answer…" value={f.answer}
            onChange={(e) => setF({ ...f, answer: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() } }} />
          {showLink && <input className="cb-link-in" placeholder="https://" value={f.link || ''} onChange={(e) => setF({ ...f, link: e.target.value })} />}
          <div className="cb-new-row">
            {!showLink && <button type="button" className="cb-chip-btn" onClick={() => setShowLink(true)}>+ Add link</button>}
            <label className="cb-vis"><span className={`cb-switch ${f.visible ? 'on' : ''}`} onClick={() => setF({ ...f, visible: !f.visible })} role="switch" aria-checked={f.visible} tabIndex={0} /> Show to patients</label>
            <span className="cb-hint">Press Enter to save</span>
            {f.id && <button type="button" className="btn btn-light btn-sm" onClick={() => { setF(empty); setShowLink(false) }}>Cancel</button>}
            <button className="btn btn-primary btn-sm cb-save">{f.id ? 'Update' : 'Save'}</button>
          </div>
          {msg && <div className="alert alert-success py-2 small mt-2 mb-0">{msg}</div>}
          {err && <div className="alert alert-danger py-2 small mt-2 mb-0">{err}</div>}
        </form>

        {/* اللائحة: السؤال وتحته الجواب، وعاليمين كبسة الإظهار والتعديل والمحي */}
        {view.map((item) => (
          <div key={item.id} className={`cb-item ${item.visible ? '' : 'off'} ${item.isNew ? 'row-new' : ''}`}>
            <div className="cb-text">
              <h4>{item.question} {item.isNew && <span className="badge bg-success">New</span>} {!item.visible && <span className="cb-tag">Hidden</span>}</h4>
              <p>{item.answer}</p>
              {item.link && <a href={item.link} target="_blank" rel="noopener noreferrer">{item.link}</a>}
            </div>
            <span className={`cb-switch ${item.visible ? 'on' : ''}`} title={item.visible ? 'Hide from patients' : 'Show to patients'} role="switch" aria-checked={item.visible} tabIndex={0} onClick={() => toggle(item)} />
            <button className="btn btn-sm btn-link p-1" title="Edit" onClick={() => edit(item)}><Pencil size={15} /></button>
            <button className="btn btn-sm btn-link text-danger p-1" title="Delete" onClick={() => setDel(item)}><Trash2 size={15} /></button>
          </div>
        ))}
        {list.length === 0 && <div className="text-center text-muted py-4">{faqs.length ? 'No question matches your search.' : 'No questions yet. Write the first one above.'}</div>}
        {!text && list.length > 5 && (
          <button type="button" className="faq-more" onClick={() => setMore(!more)}>
            {more ? 'Show less' : `Show all ${list.length} questions`} <ChevronRight size={15} className={more ? 'up' : ''} />
          </button>
        )}
      </div>

      {del && <Modal title="Delete question?" onClose={() => setDel(null)} footer={<>
        <button className="btn btn-secondary" onClick={() => setDel(null)}>No</button>
        <button className="btn btn-danger" onClick={async () => { const r = await deleteFaq(del.id); if (r.error) alert(r.error); setDel(null) }}>Yes, delete</button></>}>
        <p className="mb-0">"{del.question}" will no longer be answered by the chatbot.</p>
      </Modal>}
    </>
  )
}

/* ---------------- Reviews ---------------- */
// كل التقييمات بنافذة كبيرة: 20، ولمّا توصل لتحت بيزيد 20
function AllReviews({ list, card }) {
  const more = useMore(list.length, 20)
  return (
    <div className="dl-box rv-grid rv-all rv-list-card" ref={more.box}>
      {list.slice(0, more.n).map(card)}
      {more.more && <div ref={more.end} className="rv-grid-end" aria-hidden="true"><Skeleton /></div>}
    </div>
  )
}

export function Reviews() {
  const { reviews, patientOf, setReviewVisible, deleteReview } = useStore()
  const [filter, setFilter] = useState('all')
  const [del, setDel] = useState(null)
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const shown = reviews.filter((r) => r.visible).length
  const list = reviews.filter((r) => filter === 'all' || (filter === 'new' ? !r.visible : r.visible))
  const count = (n) => reviews.filter((r) => r.rating === n).length
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date)) // الأجدد أوّل
  const [all, setAll] = useState(false) // نافذة كل التقييمات
  // كارد تقييم واحد
  const card = (r, i) => {
    const name = patientOf(r.patientId).name
    return (
      <div key={`${filter}-${r.id}`} className={`rv-card ${r.visible ? 'on' : 'off'}`} style={{ '--d': `${Math.min(i, 8) * 0.07}s` }}>
        <div className="d-flex align-items-center gap-3">
          <Face p={patientOf(r.patientId)} />
          <div className="flex-grow-1" style={{ minWidth: 0 }}>
            <div className="fw-bold text-truncate">{name}</div>
            <div className="d-flex align-items-center gap-2 small text-muted"><Stars value={r.rating} size={14} /> {shortDate(r.date)}</div>
          </div>
          <span className={`rv-tag ${r.visible ? 'on' : 'off'}`}>{r.visible ? <><Eye size={13} /> Shown</> : <><EyeOff size={13} /> Hidden</>}</span>
        </div>
        {r.comment ? <p className="rv-quote">{r.comment}</p> : <p className="rv-quote empty">No comment, stars only.</p>}
        <div className="d-flex align-items-center gap-2 flex-wrap">
          <div className="form-check form-switch mb-0">
            <input className="form-check-input" type="checkbox" id={`rv${r.id}`} checked={!!r.visible} onChange={async () => { const res = await setReviewVisible(r.id, !r.visible); if (res.error) alert(res.error) }} />
            <label className="form-check-label small fw-600" htmlFor={`rv${r.id}`}>Show on website</label>
          </div>
          <button className="btn btn-sm btn-outline-danger ms-auto" onClick={() => setDel(r)}><Trash2 size={14} /> Delete</button>
        </div>
      </div>
    )
  }
  const avgShown = useCountUp(avg)
  const FILTERS = [['all', `All (${reviews.length})`], ['new', `Waiting (${reviews.length - shown})`], ['shown', `Shown (${shown})`]]
  const idx = FILTERS.findIndex(([k]) => k === filter)
  return (
    <>
      <PageHeader title="Reviews" />
      {/* شريط واحد فوق: المعدّل، النسب، والفلتر. واللائحة تحته بكل العرض */}
      <div className="card rv-strip">
        <div className="rv-strip-in">
          <div className="rv-score">
            {/* دايرة بتتعبّى حسب المعدّل من 5 */}
            <div className="rv-ring" style={{ '--p': avg / 5 }}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs><linearGradient id="rvRingGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" className="rv-stop-a" /><stop offset="100%" className="rv-stop-b" /></linearGradient></defs>
                <circle cx="60" cy="60" r="52" className="rv-ring-bg" />
                <circle cx="60" cy="60" r="52" className="rv-ring-fg" />
              </svg>
              <div className="rv-ring-num"><b>{avg ? avgShown.toFixed(1) : '–'}</b><small>out of 5</small></div>
            </div>
            <div>
              <div className="rv-stars"><Stars value={avg} size={20} /></div>
              <div className="small text-muted mt-1"><b>{reviews.length}</b> review{reviews.length === 1 ? '' : 's'} · <b>{shown}</b> on the website</div>
            </div>
          </div>
          <div className="rv-bars">
            {[5, 4, 3, 2, 1].map((n, i) => {
              const pct = reviews.length ? Math.round((count(n) / reviews.length) * 100) : 0
              return (
                <div key={n} className="rv-bar-row">
                  <span className="rv-bar-n">{n}<Star size={11} /></span>
                  <div className="rv-track flex-grow-1"><div className="rv-fill" style={{ width: `${pct}%`, '--d': `${0.2 + i * 0.1}s` }} /></div>
                  <span className="rv-bar-pct">{pct}%</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
      <div className="card rv-list-card">
        <div className="card-header flex-wrap gap-3"><Star size={17} /> Patient reviews
          <div className="ap-seg ms-auto" style={{ '--n': FILTERS.length, '--i': idx, minWidth: 'min(100%, 360px)' }}>
            <span className="ap-seg-pill" />
            {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        </div>
            <div className="card-body">
              {sorted.length === 0 ? <div className="text-center text-muted py-5">{reviews.length ? 'No reviews in this list.' : 'No reviews yet. Patients can rate a visit after it is marked Done.'}</div> : <>
                {/* آخر 4 بس، والباقي بزر View all */}
                <div className="rv-grid">{sorted.slice(0, 4).map(card)}</div>
                {sorted.length > 4 && <button type="button" className="rv-viewall" onClick={() => setAll(true)}>View all {sorted.length} reviews <ChevronRight size={16} /></button>}
              </>}
            </div>
      </div>
      {all && <Modal wide title={`All reviews (${sorted.length})`} onClose={() => setAll(false)}><AllReviews list={sorted} card={card} /></Modal>}
      {del && (
        <Modal title="Delete review?" onClose={() => setDel(null)} footer={<>
          <button className="btn btn-secondary" onClick={() => setDel(null)}>No</button>
          <button className="btn btn-danger" onClick={async () => { const res = await deleteReview(del.id); if (res.error) alert(res.error); setDel(null) }}>Yes, delete</button>
        </>}><p className="mb-0 text-muted">The review from {patientOf(del.patientId).name} will be removed for good.</p></Modal>
      )}
    </>
  )
}
