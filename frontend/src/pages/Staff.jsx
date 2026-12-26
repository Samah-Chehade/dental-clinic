import { Fragment, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CalendarDays, CalendarClock, DollarSign, XCircle, Activity, BarChart3, List, Search, UserPlus, Info, Upload, Trash2, Mail, Moon, Stethoscope, User, Phone, ChevronRight, Camera, Check, Sun, CheckCircle2, BellRing, Clock, X } from 'lucide-react'
import { useStore } from '../store'
import { PageHeader, THEMES } from '../components/Layouts'
import { Modal, SmallBox, StatusBadge, Avatar, Stars, Face, AzList, DateList, useMore, Skeleton, dateTitle } from '../components/ui'
import { addDays, shortDate, longDate, fmtTime, dayMonth, parse, mondayOf } from '../utils'
import { reasons } from '../data'
import { api, useServer } from '../api'

const money = (n) => '$' + n.toLocaleString('en-US')

/* ---------------- Dashboard (both roles) ---------------- */
export function Dashboard() {
  const { user, appointments, treatments, reviews, patientOf, TODAY, updateAppointment } = useStore()
  const nav = useNavigate()
  const today = appointments.filter((a) => a.date === TODAY && a.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time))
  const tomorrow = appointments.filter((a) => a.date === addDays(TODAY, 1) && a.status !== 'cancelled')
  const waiting = treatments.filter((t) => t.date === TODAY && !t.paid).reduce((s, t) => s + t.price, 0)
  const weekStart = mondayOf(TODAY), weekEnd = addDays(weekStart, 6)
  const inWeek = (d) => d >= weekStart && d <= weekEnd
  const cancelledWeek = appointments.filter((a) => a.status === 'cancelled' && inWeek(a.date)).length
  const paidSum = (f) => treatments.filter((t) => t.paid && f(t.date)).reduce((s, t) => s + t.price, 0)
  const incomeToday = paidSum((d) => d === TODAY)
  const incomeMonth = paidSum((d) => d.slice(0, 7) === TODAY.slice(0, 7))
  const mon = mondayOf(TODAY)
  const treatWeek = treatments.filter((t) => !t.noCharge && t.date >= mon && t.date <= addDays(mon, 6)).length
  const doctor = user.role === 'doctor'
  const prevMonth = (() => { const d = new Date(Number(TODAY.slice(0, 4)), Number(TODAY.slice(5, 7)) - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` })()
  const incomePrev = paidSum((d) => d.slice(0, 7) === prevMonth)
  const trend = incomePrev > 0 ? Math.round(((incomeMonth - incomePrev) / incomePrev) * 100) : null
  const hour = new Date().getHours()
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const parts = user.name.split(' ')
  const short = parts[0] === 'Dr.' ? `Dr. ${parts[1] || ''}` : parts[0]
  const avg = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0
  const left = today.filter((a) => a.status === 'booked').length
  const { nowTime } = useStore()
  // the next appointment still to come today (its dot pulses)
  const nextId = (today.find((a) => (a.status === 'booked' || a.status === 'inclinic') && a.time >= nowTime().slice(0, 2) + ':00') || {}).id

  return (
    <>
      <div className="welcome">
        <div className="w-text">
          <div className="w-date">{longDate(TODAY)}</div>
          <h1>{hello}, {short} <span className="wave" aria-hidden="true">👋</span></h1>
          <p>{today.length === 0 ? 'No appointments today. Enjoy a calm day.' : `You have ${today.length} appointment${today.length === 1 ? '' : 's'} today${left ? `, ${left} still to come` : ''}.`}</p>
        </div>
        {doctor && reviews.length > 0 && (
          <Link to="/staff/reviews" className="w-rating">
            <span className="w-rnum">{avg.toFixed(1)}</span>
            <span><Stars value={avg} size={15} /><span className="d-block small">{reviews.length} patient review{reviews.length === 1 ? '' : 's'}</span></span>
          </Link>
        )}
        <span className="w-blob b1" /><span className="w-blob b2" />
      </div>
      <div className="row">
        <div className="col-lg-3 col-6"><SmallBox value={today.length} label="Today's appointments" color="primary" icon={CalendarDays} onClick={(e) => { e.preventDefault(); nav('/staff/appointments') }} /></div>
        {doctor ? <>
          <div className="col-lg-3 col-6"><SmallBox value={money(incomeToday)} label="Income today" color="success" icon={DollarSign} onClick={(e) => { e.preventDefault(); nav('/staff/income') }} /></div>
          <div className="col-lg-3 col-6"><SmallBox value={money(incomeMonth)} label="Income this month" note={trend === null ? null : <span className={trend >= 0 ? "up" : "down"}>{trend >= 0 ? "↑" : "↓"} {Math.abs(trend)}% vs last month</span>} color="warning" icon={BarChart3} onClick={(e) => { e.preventDefault(); nav('/staff/income') }} /></div>
          <div className="col-lg-3 col-6"><SmallBox value={treatWeek} label="Treatments this week" color="info" icon={Activity} onClick={(e) => { e.preventDefault(); nav('/staff/files') }} /></div>
        </> : <>
          <div className="col-lg-3 col-6"><SmallBox value={tomorrow.length} label="Tomorrow" color="success" icon={CalendarClock} onClick={(e) => { e.preventDefault(); nav('/staff/reminders') }} /></div>
          <div className="col-lg-3 col-6"><SmallBox value={money(waiting)} label="Waiting for payment" color="warning" icon={DollarSign} onClick={(e) => { e.preventDefault(); nav('/staff/payments') }} /></div>
          <div className="col-lg-3 col-6"><SmallBox value={cancelledWeek} label="Cancelled this week" color="danger" icon={XCircle} onClick={(e) => { e.preventDefault(); nav('/staff/appointments') }} /></div>
        </>}
      </div>
      <div className="card">
        <div className="card-header"><List size={17} /> {doctor ? "Today's schedule" : "Today's appointments"} <span className="ms-auto text-muted fw-normal small">{longDate(TODAY)}</span></div>
        <div className="card-body d-flex flex-column gap-2">
          {today.length === 0 && <div className="text-center text-muted py-4">No appointments today.</div>}
          {today.map((a, i) => {
            const p = patientOf(a.patientId)
            const isNext = a.id === nextId
            return (
              <div key={a.id} className={`ap-row dash-row ${a.status} ${isNext ? 'is-next' : ''}`} style={{ '--d': `${0.2 + i * 0.06}s` }}>
                <div className={`ap-date dash-time ${isNext ? 'today' : ''}`}><b>{fmtTime(a.time)}</b><span>{isNext ? 'Next' : a.time < nowTime() ? 'Earlier' : 'Later'}</span></div>
                <div className="ap-who">
                  <Face p={p} />
                  <span style={{ minWidth: 0 }}><span className="d-block fw-bold text-truncate">{p.name}</span><span className="d-block small text-muted">{p.phone}</span></span>
                </div>
                <div className="ap-reason">{a.reason}</div>
                <div className={`ap-status ${a.status} ${isNext ? 'live' : ''}`}>
                  <span className="dot" />
                  {doctor
                    ? <span className="dash-status">{{ booked: 'Booked', inclinic: 'In clinic', done: 'Done', cancelled: 'Cancelled' }[a.status]}</span>
                    : <select value={a.status} onChange={async (e) => { const r = await updateAppointment(a.id, { status: e.target.value }); if (r.error) alert(r.error) }} aria-label="Status">
                      <option value="booked">Booked</option><option value="inclinic" disabled={a.date > TODAY}>In clinic</option><option value="done" disabled={a.date > TODAY}>Done</option><option value="cancelled">Cancelled</option>
                    </select>}
                </div>
                {doctor && <Link className="pf-open" to={`/staff/files/${a.patientId}`}>Open file <ChevronRight size={16} /></Link>}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}

/* ---------------- Calendar ---------------- */
export function NewAppointmentModal({ onClose, preset }) {
  const { patients, freeSlots, book, TODAY } = useStore()
  const [f, setF] = useState({ patientId: '', date: preset?.date || TODAY, time: preset?.time || '', reason: 'Check-up' })
  const [err, setErr] = useState('')
  const slots = freeSlots(f.date).filter((s) => s.free)
  const save = async () => {
    if (!f.patientId) return setErr('Select the patient')
    if (!f.time) return setErr('Choose a free time')
    const r = await book({ ...f, patientId: Number(f.patientId) })
    if (r.error) return setErr(r.error) // e.g. 409: the time was just taken
    onClose(true)
  }
  return (
    <Modal title="New Appointment" onClose={() => onClose(false)} footer={<>
      <button className="btn btn-secondary px-3" onClick={() => onClose(false)}>Close</button>
      <button className="btn btn-primary px-4" onClick={save}>Save</button></>}>
      <label className="form-label fw-600 small">Patient</label>
      <select className="form-select mb-3" value={f.patientId} onChange={(e) => setF({ ...f, patientId: e.target.value })}>
        <option value="">Select patient (who called)</option>
        {patients.map((p) => <option key={p.id} value={p.id}>{p.name} — {p.phone}</option>)}
      </select>
      <label className="form-label fw-600 small">Date</label>
      <input type="date" className="form-control mb-3" min={TODAY} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value, time: '' })} />
      <label className="form-label fw-600 small">Time</label>
      <select className="form-select mb-3" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })}>
        <option value="">{slots.length ? 'Choose a free time' : 'Clinic closed / no free time'}</option>
        {slots.map((s) => <option key={s.time} value={s.time}>{fmtTime(s.time)} (free)</option>)}
      </select>
      <label className="form-label fw-600 small">Reason</label>
      <select className="form-select" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>{reasons.map((r) => <option key={r}>{r}</option>)}</select>
      {err && <div className="alert alert-danger py-2 small mt-3 mb-0">{err}</div>}
    </Modal>
  )
}

export function Calendar() {
  const { appointments, patientOf, TODAY, nowTime } = useStore()
  const [monday, setMonday] = useState(() => mondayOf(TODAY))
  const [dir, setDir] = useState('') // which way the week slides: 'next' or 'prev'
  const [modal, setModal] = useState(null)
  const [msg, setMsg] = useState('')
  const [now, setNow] = useState(nowTime())
  useEffect(() => { const t = setInterval(() => setNow(nowTime()), 60000); return () => clearInterval(t) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const days = Array.from({ length: 6 }, (_, i) => addDays(monday, i))
  const hours = Array.from({ length: 8 }, (_, i) => 9 + i)
  // each hour is as tall as needed so the calendar ends right at the bottom of the screen (between 38 and 72 px)
  const [H, setH] = useState(44)
  const box = useRef(null)
  useEffect(() => {
    const fit = () => {
      const first = box.current?.querySelector('.col .line')
      const foot = box.current?.parentElement.querySelector('.card-footer')
      if (!first) return
      const free = window.innerHeight - first.getBoundingClientRect().top - (foot ? foot.offsetHeight : 0) - 18
      setH(Math.max(38, Math.min(72, Math.floor(free / 8))))
    }
    fit()
    const t = setTimeout(fit, 700) // measure again after the page has finished sliding in
    window.addEventListener('resize', fit)
    return () => { clearTimeout(t); window.removeEventListener('resize', fit) }
  }, [])
  const short = (n) => { const [a, b] = n.trim().split(/\s+/); return b ? `${a} ${b[0]}.` : a }
  const go = (n) => { setDir(n > 0 ? 'next' : 'prev'); setMonday(addDays(monday, n)) }
  // where the "now" line sits in today's column (only between 9:00 and 17:00)
  const [nh, nm] = now.split(':').map(Number)
  const nowTop = (nh - 9) * H + (nm / 60) * H
  const showNow = nh >= 9 && nh < 17
  const label = { booked: 'Booked', inclinic: 'In clinic', done: 'Done', cancelled: 'Cancelled' }

  return (
    <>
      <PageHeader title="Calendar" right={<button className="btn btn-primary" onClick={() => setModal({})}>+ New Appointment</button>} />
      {msg && <div className="alert alert-success py-2">{msg}</div>}
      <div className="card">
        <div className="card-header">
          <button className="btn btn-sm btn-light" onClick={() => go(-7)}>‹</button>
          <span className="mx-2">{dayMonth(days[0])} – {dayMonth(days[5])} {days[5].slice(0, 4)}</span>
          <button className="btn btn-sm btn-light" onClick={() => go(7)}>›</button>
          <span className="ms-auto small text-muted fw-normal d-none d-md-inline">Click an empty hour to book it</span>
        </div>
        <div ref={box} className="card-body p-2" style={{ overflowX: 'auto', overflowY: 'hidden' }}>
          <div key={monday} className={`week ${dir ? 'slide-' + dir : ''}`} style={{ '--h': `${H}px` }}>
            <div />
            {days.map((d) => {
              const [name, num] = shortDate(d).split(' ')
              return <div key={d} className={`wh ${d === TODAY ? 'today' : ''}`}><span className="wh-name">{name}</span><span className="wh-num">{num}</span></div>
            })}
            <div>{hours.map((h) => <div key={h} className="hr">{h}:00</div>)}</div>
            {days.map((d) => (
              <div key={d} className={`col ${d === TODAY ? 'is-today' : ''}`}>
                {hours.map((h) => <div key={h} className={`line ${d >= TODAY ? 'can-book' : ''}`} onClick={() => d >= TODAY && setModal({ date: d, time: `${String(h).padStart(2, '0')}:00` })} />)}
                {d === TODAY && showNow && <div className="now-line" style={{ top: nowTop }}><span className="now-dot" /></div>}
                {appointments.filter((a) => a.date === d).sort((a, b) => a.time.localeCompare(b.time)).map((a, i) => {
                  const [hh, mm] = a.time.split(':').map(Number)
                  const top = (hh - 9) * H + (mm / 60) * H + 2
                  const name = patientOf(a.patientId).name
                  return (
                    <div key={a.id} className={`ev-wrap ${hh >= 14 ? 'tip-up' : ''}`} style={{ top, height: H / 2 - 3, '--d': `${0.15 + i * 0.08}s` }}>
                      <div className={`ev ${a.status}`}><span className="ev-time">{a.time}</span> <b>{short(name)}</b> · {a.reason}</div>
                      <div className="ev-tip">
                        <div className="fw-bold">{name}</div>
                        <div>{fmtTime(a.time)} · {a.reason}</div>
                        <span className={`ev-tag ${a.status}`}>{label[a.status] || a.status}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="card-footer bg-transparent small d-flex flex-wrap gap-3">
          <span><span className="badge bg-primary">&nbsp;</span> Booked</span><span><span className="badge bg-warning">&nbsp;</span> In clinic</span>
          <span><span className="badge bg-success">&nbsp;</span> Done</span><span><span className="badge bg-danger">&nbsp;</span> Cancelled</span>
        </div>
      </div>
      {modal && <NewAppointmentModal preset={modal} onClose={(ok) => { setModal(null); if (ok) setMsg('Appointment saved.') }} />}
    </>
  )
}

/* ---------------- Appointments list ---------------- */
// Counts from the old number to the new one in about half a second
function useCount(value) {
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const from = shown, start = performance.now()
    let raf
    const step = (t) => {
      const k = Math.min(1, (t - start) / 600)
      setShown(Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return shown
}

// Colours the part of the name that matches the search
export function Highlight({ text, q }) {
  const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return text
  return <>{text.slice(0, i)}<mark className="ap-mark">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>
}

export function Appointments() {
  const { appointments, patientOf, updateAppointment, TODAY } = useStore()
  const [filter, setFilter] = useState('upcoming')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(false)
  const FILTERS = [['upcoming', 'Upcoming'], ['today', 'Today'], ['done', 'Done'], ['cancelled', 'Cancelled'], ['all', 'All']]
  const match = (a, f) => f === 'all' || (f === 'today' ? a.date === TODAY : f === 'upcoming' ? a.date >= TODAY && (a.status === 'booked' || a.status === 'inclinic') : a.status === f)
  const list = appointments
    .filter((a) => match(a, filter))
    .filter((a) => patientOf(a.patientId).name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  // Upcoming: منبيّن أوّل يومين فيهن مواعيد بس، والباقي ورا كبسة Show all
  const [showAll, setShowAll] = useState(false)
  useEffect(() => setShowAll(false), [filter])
  const days = [...new Set(list.map((a) => a.date))]
  const short = filter === 'upcoming' && !q && days.length > 2
  const shown = short && !showAll ? list.filter((a) => days.indexOf(a.date) < 2) : list
  const count = (f) => appointments.filter((a) => match(a, f)).length
  const stats = [
    ['today', 'Today', CalendarClock, useCount(count('today'))],
    ['upcoming', 'Upcoming', CalendarDays, useCount(count('upcoming'))],
    ['done', 'Done', Activity, useCount(count('done'))],
    ['cancelled', 'Cancelled', XCircle, useCount(count('cancelled'))],
  ]
  const idx = FILTERS.findIndex(([k]) => k === filter)
  return (
    <>
      <PageHeader title="Appointments" right={<button className="btn btn-primary" onClick={() => setModal(true)}>+ New Appointment</button>} />
      <div className="ap-stats mb-4">
        {stats.map(([k, label, Icon, n], i) => (
          <button key={k} className={`ap-stat ${k} ${filter === k ? 'on' : ''}`} style={{ '--d': `${i * 0.08}s` }} onClick={() => setFilter(k)}>
            <span className="ap-stat-ic"><Icon size={18} /></span>
            <b>{n}</b><span>{label}</span>
          </button>
        ))}
      </div>
      <div className="card">
        <div className="card-header flex-wrap gap-3">
          <div className="ap-seg" style={{ '--n': FILTERS.length, '--i': idx }}>
            <span className="ap-seg-pill" />
            {FILTERS.map(([k, l]) => <button key={k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
          <div className="ap-search ms-auto"><Search size={15} /><input className="form-control form-control-sm" placeholder="Search patient" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        <div className="card-body ap-clean">
          <DateList items={shown} dateOf={(a) => a.date} resetKey={filter + q} empty="No appointments here." render={(a, i) => {
            const p = patientOf(a.patientId)
            const live = a.date === TODAY && (a.status === 'booked' || a.status === 'inclinic')
            return (
              <div key={`${filter}-${a.id}`} className={`ap-row ${a.status}`} style={{ '--d': `${Math.min(i, 10) * 0.05}s` }}>
                <div className="ap-time">{fmtTime(a.time)}</div>
                <div className="ap-who">
                  <Face p={p} />
                  <span style={{ minWidth: 0 }}><span className="d-block fw-bold text-truncate"><Highlight text={p.name} q={q} /></span><span className="d-block small text-muted">{p.phone}</span></span>
                </div>
                <div className="ap-reason">{a.reason}</div>
                <div className={`ap-status ${a.status} ${live ? 'live' : ''}`}>
                  <span className="dot" />
                  <select value={a.status} onChange={async (e) => { const r = await updateAppointment(a.id, { status: e.target.value }); if (r.error) alert(r.error) }} aria-label="Status">
                    <option value="booked">Booked</option><option value="inclinic" disabled={a.date > TODAY}>In clinic</option><option value="done" disabled={a.date > TODAY}>Done</option><option value="cancelled">Cancelled</option>
                  </select>
                </div>
              </div>
            )
          }} />
          {short && (
            <button type="button" className="ap-more" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show less' : `Show all upcoming (${list.length})`} <ChevronRight size={15} className={showAll ? 'up' : ''} />
            </button>
          )}
        </div>
      </div>
      {modal && <NewAppointmentModal onClose={() => setModal(false)} />}
    </>
  )
}

/* ---------------- Patients ---------------- */
export function Patients() {
  const { user, patients, addPatient, appointments, TODAY } = useStore()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ name: '', phone: '', email: '' })
  const [msg, setMsg] = useState(null)
  const [view, setView] = useState(null)
  const [fresh, setFresh] = useState(null) // id of the patient just added (the row glows)
  const [open, setOpen] = useState(false) // فورم الزيادة مفتوح أو لأ
  const nav = useNavigate()
  const list = patients.filter((p) => (p.name + p.phone.replace(/\s/g, '') + p.phone).toLowerCase().includes(q.toLowerCase().trim())).sort((a, b) => a.name.localeCompare(b.name))
  const save = async (e) => {
    e.preventDefault()
    if (!f.name || !f.phone) return setMsg(['danger', 'Name and phone are required'])
    const r = await addPatient(f)
    if (r.error) return setMsg(['danger', r.error])
    const id = r.id; setF({ name: '', phone: '', email: '' }); setMsg(['success', `${f.name} was added.`])
    setFresh(id); setTimeout(() => setFresh(null), 2500)
  }
  const nextOf = (id) => appointments.filter((a) => a.patientId === id && a.date >= TODAY && a.status !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0]
  const ini = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <>
      <PageHeader title="Patients" />
      {/* فوق: البحث وعدد المرضى وكبسة الزيادة */}
      <div className="cb-top">
        <label className="cb-search pt27-search"><Search size={16} /><input placeholder="Search by name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <span className="pt27-count">{list.length} patient{list.length === 1 ? '' : 's'}</span>
        <button type="button" className="btn btn-primary pt27-add" onClick={() => { setOpen(!open); setMsg(null) }}>
          {open ? <><X size={16} /> Close</> : <><UserPlus size={16} /> Add patient</>}
        </button>
      </div>

      <div className="cb-panel">
        {/* فورم الزيادة: بيطلع فوق اللائحة بس لمّا تكبسي Add patient */}
        {open && (
          <form className="pt27-new" onSubmit={save}>
            <div className="icon-field"><User size={16} /><input className="form-control" placeholder="Full name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></div>
            <div className="icon-field"><Phone size={16} /><input className="form-control" placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div className="icon-field"><Mail size={16} /><input type="email" className="form-control" placeholder="Email (optional)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            <button className="btn btn-primary">Save</button>
            {msg && <div className={`alert alert-${msg[0]} py-2 small mb-0 pt27-msg`}>{msg[1]}</div>}
          </form>
        )}
        {/* اللائحة: سطور بلا بوكسات، والسطر كلّو بينكبس */}
        <div className="pt27-list">
          <AzList items={list} resetKey={q} empty="No patient found" render={(p) => {
            const next = nextOf(p.id)
            return (
              <button key={p.id} className={`pt27-row ${fresh === p.id ? 'is-fresh' : ''}`} onClick={() => user.role === 'doctor' ? nav(`/staff/files/${p.id}`) : setView(p)}>
                <Face p={p} />
                <span className="pt27-who"><b><Highlight text={p.name} q={q} /></b><small><Highlight text={p.phone} q={q} /></small></span>
                {next && <span className="pt27-next"><CalendarDays size={13} /> {shortDate(next.date).split(' ').slice(0, 2).join(' ')} · {fmtTime(next.time)}</span>}
                <ChevronRight size={18} className="pt27-arrow" />
              </button>
            )
          }} />
        </div>
      </div>
      {view && (
        <Modal title="Patient" onClose={() => setView(null)} footer={<button className="btn btn-secondary" onClick={() => setView(null)}>Close</button>}>
          <div className="pt-head">
            <span className="sec-av">{ini(view.name)}</span>
            <span style={{ minWidth: 0 }}><span className="d-block fw-bold fs-5">{view.name}</span>
              <span className="d-block small text-muted"><Phone size={13} /> {view.phone}</span>
              <span className="d-block small text-muted"><Mail size={13} /> {view.email || 'No email'}</span></span>
          </div>
          <div className="fw-600 small mt-3 mb-2">Appointments</div>
          <div className="pt-list">
            {appointments.filter((a) => a.patientId === view.id).sort((a, b) => b.date.localeCompare(a.date)).map((a, i) => (
              <div key={a.id} className="pt-item" style={{ '--d': `${i * 0.06}s` }}>
                <span>{shortDate(a.date)} · {fmtTime(a.time)} · {a.reason}</span><StatusBadge status={a.status} />
              </div>
            ))}
            {!appointments.some((a) => a.patientId === view.id) && <div className="small text-muted">No appointments yet.</div>}
          </div>
          <div className="small text-muted mt-3">Medical notes are visible to the doctor only.</div>
        </Modal>
      )}
    </>
  )
}

/* ---------------- Reminders ---------------- */
const SEND_HOUR = 16 // نفس الساعة يلّي بالباكند (reminders.js): ٤ بعد الضهر

// صفحة التذكيرات بستايل 2027: فوق في عدّاد للإرسال، وتحت لائحة مواعيد بكرا
export function Reminders() {
  const { appointments, patientOf, TODAY } = useStore()
  const tomorrow = addDays(TODAY, 1)
  const list = appointments.filter((a) => a.date === tomorrow && a.status === 'booked').sort((a, b) => a.time.localeCompare(b.time))
  const withEmail = list.filter((a) => patientOf(a.patientId).email)
  // حالة كل تذكير من جدول reminders: رقم الموعد -> 'sent' أو 'failed'
  const [state, setState] = useState({})
  const [more, setMore] = useState(false) // منبيّن أوّل ٥ بس، والباقي بكبسة
  useEffect(() => {
    if (useServer) api('/reminders').then((rows) => setState(Object.fromEntries(rows.map((r) => [r.appointmentId, r.status])))).catch(() => {})
  }, [])
  // الساعة هلّق، منجدّدها كل دقيقة كرمال العدّاد
  const [now, setNow] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t) }, [])

  // بلا سيرفر (النسخة التجريبية) منعتبر كل يلّي عندهم إيميل انبعتلهم
  const stateOf = (a) => (useServer ? state[a.id] : 'sent')
  const sent = withEmail.filter((a) => stateOf(a) === 'sent').length
  const failed = withEmail.filter((a) => stateOf(a) === 'failed').length
  const waiting = withEmail.length - sent - failed
  const noEmail = list.length - withEmail.length
  const pct = withEmail.length ? Math.round((sent / withEmail.length) * 100) : 0

  // قدّيش باقي للساعة ٤ اليوم
  const sendAt = new Date(now); sendAt.setHours(SEND_HOUR, 0, 0, 0)
  const left = sendAt - now
  const hrs = Math.floor(left / 3600000), mins = Math.floor((left % 3600000) / 60000)

  return (
    <>
      <PageHeader title="Reminders" />

      {/* فوق: العدّاد والدائرة */}
      <div className="rm-hero">
        <div className="rm-ring" style={{ '--pct': pct }}>
          <div><b>{sent}</b><span>of {withEmail.length}</span></div>
        </div>
        <div className="rm-hero-text">
          <div className="rm-kicker"><BellRing size={14} /> Automatic email reminders</div>
          {left > 0
            ? <h2>Sending today at 4:00 PM <span>in {hrs > 0 ? `${hrs}h ` : ''}{mins}m</span></h2>
            : <h2>Sent today at 4:00 PM</h2>}
          <p>Every day at 4 PM, each patient booked for tomorrow gets an email.</p>
        </div>
        <div className="rm-stats">
          <div><i className="ok" /> <b>{sent}</b> Sent</div>
          <div><i className="wait" /> <b>{waiting}</b> {left > 0 ? 'Waiting' : 'Not sent'}</div>
          {failed > 0 && <div><i className="bad" /> <b>{failed}</b> Failed</div>}
          <div><i className="none" /> <b>{noEmail}</b> No email</div>
        </div>
      </div>

      {/* لائحة مواعيد بكرا */}
      <div>
        <div>
          <div className="rm-panel">
            <div className="rm-head"><CalendarClock size={17} /> Tomorrow · {longDate(tomorrow)}<span>{list.length} appointments</span></div>
            {(more ? list : list.slice(0, 5)).map((a) => {
              const p = patientOf(a.patientId)
              const st = !p.email ? 'none' : ({ sent: 'ok', failed: 'bad' })[stateOf(a)] || 'wait'
              return (
                <div key={a.id} className="rm-row">
                  <span className="rm-time">{fmtTime(a.time)}</span>
                  <span className={`rm-dot ${st}`} />
                  <div className="rm-who">
                    <b>{p.name}</b>
                    <small>{a.reason} · {p.email || p.phone || 'No contact'}</small>
                  </div>
                  {st === 'ok' && <span className="rm-chip ok"><CheckCircle2 size={13} /> Sent</span>}
                  {st === 'bad' && <span className="rm-chip bad">Failed</span>}
                  {st === 'wait' && <span className="rm-chip wait"><Clock size={13} /> {left > 0 ? '4 PM' : 'Booked late'}</span>}
                  {st === 'none' && <span className="rm-chip none"><Phone size={13} /> Call</span>}
                </div>
              )
            })}
            {list.length === 0 && <div className="text-center text-muted py-5">No appointments tomorrow.</div>}
            {left <= 0 && waiting > 0 && <div className="rm-note"><Info size={14} /> Booked after 4 PM, so no email was sent. The secretary can call them.</div>}
            {noEmail > 0 && <div className="rm-note"><Info size={14} /> {noEmail === 1 ? '1 patient has' : `${noEmail} patients have`} no email. The secretary can call them.</div>}
            {list.length > 5 && (
              <button type="button" className="faq-more" onClick={() => setMore(!more)}>
                {more ? 'Show less' : `Show all ${list.length} appointments`} <ChevronRight size={15} className={more ? 'up' : ''} />
              </button>
            )}
          </div>
        </div>

      </div>
    </>
  )
}

/* ---------------- Payments ---------------- */
export function Payments() {
  const { treatments, patientOf, markPaid, TODAY } = useStore()
  const list = treatments.filter((t) => !t.noCharge && (t.date === TODAY || !t.paid)).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')))
  const collected = list.filter((t) => t.paid).reduce((s, t) => s + t.price, 0)
  const waiting = list.filter((t) => !t.paid && !t.inTreatment).reduce((s, t) => s + t.price, 0)
  const more = useMore(list.length, 20) // 20 سطر، ولمّا توصل لتحت بيزيد 20
  return (
    <>
      <PageHeader title="Payments" />
      <div className="row">
        <div className="col-md-4"><SmallBox value={money(collected)} label="Collected today" color="success" icon={DollarSign} /></div>
        <div className="col-md-4"><SmallBox value={money(waiting)} label="Waiting for payment" color="warning" icon={CalendarClock} /></div>
        <div className="col-md-4"><SmallBox value={list.filter((t) => t.date === TODAY).length} label="Treatments today" color="primary" icon={Stethoscope} /></div>
      </div>
      <div className="card">
        <div className="card-header"><List size={17} /> Today's treatments and unpaid ones</div>
        <div className="card-body p-2">
          <div className="tbl-box" ref={more.box}>
          <table className="table table-striped mb-0">
            <thead><tr><th>Time</th><th>Patient</th><th>Treatment</th><th>Tooth</th><th>Price</th><th>Status</th></tr></thead>
            <tbody>
              {list.slice(0, more.n).map((t, i, shown) => (
                <Fragment key={t.id}>
                {(i === 0 || shown[i - 1].date !== t.date) && <tr className="tbl-date"><td colSpan={6}>{dateTitle(t.date)}</td></tr>}
                <tr>
                  <td>{t.time ? fmtTime(t.time) : '—'}{t.date !== TODAY && <span className="d-block small text-danger">{shortDate(t.date)}</span>}</td><td>{patientOf(t.patientId).name}</td><td>{t.procedure}</td><td>{t.tooth || '—'}</td>
                  <td className="fw-bold">{t.inTreatment ? '—' : money(t.price)}</td>
                  <td>{t.inTreatment ? <span className="badge bg-secondary">In treatment</span>
                    : t.paid ? <span className="badge bg-success">Paid</span>
                      : <button className="btn btn-sm btn-warning" onClick={async () => { const r = await markPaid(t.id); if (r.error) alert(r.error) }}>Mark as Paid</button>}</td>
                </tr>
                </Fragment>
              ))}
              {list.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-4">Nothing to pay. When the doctor saves a treatment, its price appears here.</td></tr>}
            </tbody>
          </table>
          {more.more && <div ref={more.end} aria-hidden="true" className="p-2"><Skeleton /></div>}
          </div>
        </div>
      </div>
    </>
  )
}

/* ---------------- Profile ---------------- */
export function Profile() {
  const { user, updateUser, resetAll } = useStore()
  const [reset, setReset] = useState(false)
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone })
  const [msg, setMsg] = useState(null)
  const [saved, setSaved] = useState(false) // the Save button shows "Saved" for 2 seconds
  const file = useRef(null)
  const pick = (e) => {
    const fl = e.target.files[0]; if (!fl) return
    if (!/image\/(png|jpe?g)/.test(fl.type)) return setMsg(['danger', 'Only JPG or PNG'])
    if (fl.size > 2 * 1024 * 1024) return setMsg(['danger', 'The photo is bigger than 2 MB'])
    const r = new FileReader(); r.onload = () => { updateUser({ photo: r.result }); setMsg(['success', 'Photo updated']) }; r.readAsDataURL(fl)
  }
  const role = user.role === 'doctor' ? 'Doctor (Admin)' : 'Secretary'
  const current = THEMES[user.theme] ? user.theme : 'ocean'
  return (
    <>
      <PageHeader title="My Profile" />
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card pr-card">
            <div className="pr-cover" />
            <div className="card-body text-center pt-0">
              <button type="button" className="pr-avatar" onClick={() => file.current.click()} aria-label="Change photo">
                <Avatar user={user} size="lg" />
                <span className="pr-cam"><Camera size={18} /></span>
              </button>
              <div className="fw-bold fs-5 mt-2">{user.name}</div>
              <span className="pr-role">{role}</span>
              <input type="file" ref={file} accept="image/png,image/jpeg" hidden onChange={pick} />
              <div className="d-flex gap-2 justify-content-center flex-wrap mt-3">
                <button className="btn btn-primary btn-sm" onClick={() => file.current.click()}><Upload size={14} /> Change Photo</button>
                <button className="btn btn-outline-danger btn-sm" disabled={!user.photo} onClick={() => { updateUser({ photo: null }); setMsg(['success', 'Photo removed — your initials are shown instead']) }}><Trash2 size={14} /> Remove Photo</button>
              </div>
              <div className="small text-muted mt-2">JPG or PNG · max 2 MB</div>
              {msg && <div className={`alert alert-${msg[0]} py-1 small mt-2 mb-0`}>{msg[1]}</div>}
            </div>
          </div>
        </div>
        <div className="col-lg-8 d-flex flex-column gap-4">
          <div className="card pr-in" style={{ '--d': '.08s' }}>
            <div className="card-header"><User size={17} /> Account Details</div>
            <form className="card-body" onSubmit={async (e) => { e.preventDefault(); const r = await updateUser(f); if (r.error) return setMsg(['danger', r.error]); setMsg(null); setSaved(true); setTimeout(() => setSaved(false), 2000) }}>
              <div className="row g-3">
                <div className="col-md-6"><label className="form-label small fw-600">Full name</label><div className="icon-field"><User size={16} /><input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div></div>
                <div className="col-md-6"><label className="form-label small fw-600">Email</label><div className="icon-field"><Mail size={16} /><input className="form-control" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div></div>
                <div className="col-md-6"><label className="form-label small fw-600">Phone</label><div className="icon-field"><Phone size={16} /><input className="form-control" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div></div>
              </div>
              <button className={`btn btn-success mt-3 ${saved ? 'btn-saved' : ''}`}>{saved ? <><CheckCircle2 size={16} /> Saved</> : 'Save Changes'}</button>
            </form>
          </div>
          <div className="card pr-in" style={{ '--d': '.16s' }}>
            <div className="card-header"><Sun size={17} /> Dashboard Color</div>
            <div className="card-body">
              <div className="small text-muted mb-3">Two colours that blend together across the menu, buttons, cards and charts. Only your account sees it.</div>
              <div className="swatch-grid mb-3">
                {Object.entries(THEMES).map(([k, [, , a, b]], i) => (
                  <button type="button" key={k} className={`swatch-item ${current === k ? 'on' : ''}`} style={{ '--d': `${i * 0.04}s` }} onClick={() => updateUser({ theme: k })} aria-pressed={current === k}>
                    <span className="swatch" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>{current === k && <Check size={18} className="swatch-check" />}</span>
                    <span className="text-capitalize">{k}</span>
                  </button>
                ))}
              </div>
              <button type="button" className={`pr-mode ${user.dark ? 'dark' : ''}`} onClick={async () => { const r = await updateUser({ dark: !user.dark }); if (r.error) alert(r.error) }} aria-pressed={!!user.dark}>
                <span className="pr-mode-knob">{user.dark ? <Moon size={14} /> : <Sun size={14} />}</span>
                <span className="pr-mode-text">{user.dark ? 'Dark mode' : 'Light mode'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      {reset && (
        <Modal title="Delete all test data?" onClose={() => setReset(false)} footer={<>
          <button className="btn btn-secondary" onClick={() => setReset(false)}>No</button>
          <button className="btn btn-danger" onClick={resetAll}>Yes, delete everything</button>
        </>}><p className="mb-0 text-muted">All patients and their accounts, appointments, treatments, payments and reviews saved in this browser will be removed. You will go back to the home page.</p></Modal>
      )}
    </>
  )
}

export { money, parse }
