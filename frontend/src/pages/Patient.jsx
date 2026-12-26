import { useEffect, useMemo, useState, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, List, Pencil, X, CheckCircle2, Stethoscope, Sparkles, Star, HeartPulse, Sun, Sunset, CalendarDays, Clock, Camera, Upload, Trash2, User, Mail, Phone } from 'lucide-react'
import { useStore } from '../store'
import { Modal, StatusBadge, Stars, Avatar } from '../components/ui'
import { PATIENT_THEMES } from '../components/Layouts'
import { parse, iso, shortDate, longDate, fmtTime, monthName } from '../utils'
import { reasons, reasonInfo } from '../data'

// Month calendar + free times. Used by Book and by Edit.
export function DateTimePicker({ date, setDate, time, setTime, exceptId }) {
  const { TODAY, nowTime, freeSlots, workingHours, loadTaken } = useStore()
  const ty = Number(TODAY.slice(0, 4)), tm = Number(TODAY.slice(5, 7)) - 1
  const [view, setView] = useState(() => { const d = parse(date || TODAY); return [d.getFullYear(), d.getMonth()] })
  const [y, m] = view
  const first = new Date(y, m, 1)
  const lead = (first.getDay() + 6) % 7 // Monday first
  const days = new Date(y, m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)]
  const closed = (d) => { const name = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]; return !workingHours.find((w) => w.day === name)?.open }
  const move = (n) => { const d = new Date(y, m + n, 1); setView([d.getFullYear(), d.getMonth()]) }
  // ask the server which times of this day are already booked
  useEffect(() => { loadTaken(date) }, [date]) // eslint-disable-line react-hooks/exhaustive-deps
  const slots = date ? freeSlots(date, exceptId) : []
  // شريط الأيام: الـ 21 يوم الجايين، وبتسحبيه بإصبعك
  const [full, setFull] = useState(false)
  const strip = useRef(null)
  const next21 = Array.from({ length: 21 }, (_, i) => { const d = parse(TODAY); d.setDate(d.getDate() + i); return d })
  const dayWord = (s) => (s === TODAY ? 'Today' : s === iso(new Date(parse(TODAY).getTime() + 86400000)) ? 'Tomorrow' : parse(s).toLocaleDateString('en', { weekday: 'short' }))
  // اليوم المختار بيجي بالنص
  useEffect(() => { strip.current?.querySelector('.ds-day.sel')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }) }, [date])
  const inStrip = next21.some((d) => iso(d) === date)

  return (
    <div className="row g-3">
      <div className="col-12">
        <div className="card mb-0 ds-card">
          <div className="card-header d-flex align-items-center">Choose a day
            <button type="button" className="ds-toggle ms-auto" onClick={() => setFull((x) => !x)}><CalendarDays size={15} /> {full ? 'Hide calendar' : 'Full calendar'}</button>
          </div>
          <div className="card-body">
            <div className="ds-strip" ref={strip}>
              {next21.map((d) => {
                const s = iso(d), off = closed(d)
                return (
                  <button type="button" key={s} disabled={off} className={`ds-day ${s === date ? 'sel' : ''} ${off ? 'off' : ''}`} onClick={() => { setDate(s); setTime('') }}>
                    <span className="ds-w">{dayWord(s)}</span>
                    <span className="ds-n">{d.getDate()}</span>
                    <span className="ds-m">{off ? 'Closed' : d.toLocaleDateString('en', { month: 'short' })}</span>
                  </button>
                )
              })}
            </div>
            {!inStrip && date && <div className="small text-muted mt-2">Chosen from the calendar: <b>{longDate(date)}</b></div>}
            {full && (
            <div className="ds-cal">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <button type="button" className="btn btn-sm btn-light" onClick={() => move(-1)} disabled={y < ty || (y === ty && m <= tm)}><ChevronLeft size={16} /></button>
              <span className="fw-bold">{monthName(m)} {y}</span>
              <button type="button" className="btn btn-sm btn-light" onClick={() => move(1)}><ChevronRight size={16} /></button>
            </div>
            <div className="cal-grid">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d} className="dow">{d}</div>)}
              {cells.map((d, i) => {
                if (!d) return <div key={i} />
                const dt = new Date(y, m, d), s = iso(dt)
                const off = s < TODAY || closed(dt)
                return <button type="button" key={i} disabled={off} className={`cal-day ${s === date ? 'sel' : ''} ${s === TODAY ? 'today' : ''} ${closed(dt) && s >= TODAY ? 'closed' : ''}`} onClick={() => { setDate(s); setTime('') }}>{d}</button>
              })}
            </div>
            </div>
            )}
          </div>
        </div>
      </div>
      <div className="col-12">
        <div className="card h-100 mb-0">
          <div className="card-header">Available times {date && <span className="text-muted fw-normal">– {shortDate(date)}</span>}</div>
          <div className="card-body">
            {!date && <p className="text-muted">Choose a day first.</p>}
            {date && slots.length === 0 && <p className="text-muted">The clinic is closed on this day.</p>}
            {[['Morning', Sun, slots.filter((s) => s.time < '12:00')], ['Afternoon', Sunset, slots.filter((s) => s.time >= '12:00')]].map(([label, Icon, list]) => list.length > 0 && (
              <div key={`${date}-${label}`} className="slot-group">
                <div className="slot-label"><Icon size={14} /> {label}</div>
                <div className="slot-grid">
                  {list.map((s, i) => {
                    const past = date === TODAY && s.time <= nowTime()
                    return <button type="button" key={s.time} style={{ '--d': `${i * 0.03}s` }} disabled={!s.free || past} className={`slot ${time === s.time ? 'sel' : ''}`} onClick={() => setTime(s.time)}>{fmtTime(s.time)}</button>
                  })}
                </div>
              </div>
            ))}
            {date && slots.length > 0 && <div className="small text-muted mt-3">Grey times are already booked.</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

const CONDITIONS = ['Diabetes', 'High blood pressure', 'Heart disease', 'Pregnant', 'Takes blood thinners', 'Asthma']

// Shown after a booking: a check mark that draws itself and a little confetti
function BookedCelebration({ a, onClose }) {
  const bits = useMemo(() => Array.from({ length: 28 }, (_, i) => ({
    left: Math.random() * 100, delay: Math.random() * 0.4, dur: 1.6 + Math.random() * 1.2, rot: Math.random() * 360,
    color: ['#0D6EFD', '#6610F2', '#22C55E', '#F59E0B', '#EC4899', '#06B6D4'][i % 6],
  })), [])
  const day = parse(a.date).toLocaleDateString('en', { weekday: 'long' })
  return (
    <div className="bk-done" role="dialog" aria-label="Appointment booked">
      <div className="bk-confetti" aria-hidden="true">{bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.color, animationDelay: `${b.delay}s`, animationDuration: `${b.dur}s`, transform: `rotate(${b.rot}deg)` }} />)}</div>
      <svg className="bk-check" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27 l7 7 l15 -16" /></svg>
      <h2 className="fs-4 fw-bold mt-2 mb-1">See you on {day}!</h2>
      <p className="text-muted mb-3"><b>{longDate(a.date)}</b> at <b>{fmtTime(a.time)}</b> · {a.reason}</p>
      <div className="d-flex gap-2 justify-content-center flex-wrap">
        <Link to="/my-appointments" className="btn btn-primary">My appointments</Link>
        <button className="btn btn-light" onClick={onClose}>Book another</button>
      </div>
    </div>
  )
}

export function Book() {
  const { user, book, TODAY, patientOf, updatePatient, addHealthNotes } = useStore()
  const me = patientOf(user.patientId)
  const askHealth = !me.healthDone
  const [mh, setMh] = useState([])
  const [allergy, setAllergy] = useState('')
  const toggle = (c) => setMh((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))
  const [date, setDate] = useState(TODAY)
  const [time, setTime] = useState('')
  const [reason, setReason] = useState('Check-up')
  const [done, setDone] = useState(null)
  const [err, setErr] = useState('')

  const confirm = async () => {
    if (!time) return setErr('Please choose a time')
    const r = await book({ patientId: user.patientId, date, time, reason })
    if (r.error) { setTime(''); return setErr(r.error) } // e.g. 409: someone just took this time
    const a = r.appointment
    if (askHealth) {
      // first booking: save the health answers (optional) for the doctor, then never ask again here
      const health = [mh.join(', '), allergy.trim() ? `Allergy: ${allergy.trim()}` : ''].filter(Boolean).join('\n')
      updatePatient(user.patientId, { healthDone: true })
      if (health) addHealthNotes(user.patientId, health) // بتنحفظ بالداتابيز بملف المريض
    }
    setDone(a); setTime(''); setErr('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const steps = [['Date', !!done || !!date], ['Time', !!done || !!time], ['Reason', !!done || (!!time && !!reason)], ['Confirm', !!done]]
  const reached = steps.filter(([, ok]) => ok).length
  return (
    <div className="container py-4 bk-page">
      <h1 className="fs-3 fw-bold mb-3 bk-title">Book an Appointment</h1>
      <div className="bk-steps mb-4" style={{ '--p': `${Math.min(reached, 3) / 3 * 100}%` }}>
        <span className="bk-line" />
        {steps.map(([label, ok], i) => (
          <div key={label} className={`bk-step ${ok ? 'ok' : ''}`}>
            <span className="bk-dot">{ok ? <CheckCircle2 size={16} /> : i + 1}</span>
            <span className="bk-lab">{label}</span>
          </div>
        ))}
      </div>
      {done && <BookedCelebration a={done} onClose={() => setDone(null)} />}
      <div className="row g-4">
        <div className="col-lg-8">
          <DateTimePicker date={date} setDate={setDate} time={time} setTime={(t) => { setTime(t); setErr('') }} />
          <div className="card mt-3 mb-0">
            <div className="card-body">
              <label className="form-label fw-600">Reason for visit</label>
              <div className="reason-pick mb-3" role="radiogroup" aria-label="Reason for visit">
                {reasons.map((r) => {
                  const Icon = r === 'Cleaning' ? Sparkles : Stethoscope
                  return (
                    <button key={r} type="button" role="radio" aria-checked={reason === r} className={`reason-opt ${reason === r ? 'on' : ''}`} onClick={() => setReason(r)}>
                      <span className="ro-ic"><Icon size={20} /></span>
                      <span><span className="d-block fw-bold">{r}</span><span className="d-block small text-muted">{reasonInfo[r]}</span></span>
                      {reason === r && <CheckCircle2 size={18} className="ro-check" />}
                    </button>
                  )
                })}
              </div>
              {askHealth && (
                <div className="first-visit">
                  <div className="d-flex align-items-start gap-2">
                    <span className="fv-ic"><HeartPulse size={18} /></span>
                    <div style={{ minWidth: 0 }}>
                      <div className="fw-bold">Before your first visit</div>
                      <div className="small text-muted">Optional. Tap anything that applies to you. Only the doctor sees it.</div>
                    </div>
                  </div>
                  <div className="mh-chips" role="group" aria-label="Health information">
                    {CONDITIONS.map((c) => <button key={c} type="button" className={`mh-chip ${mh.includes(c) ? 'on' : ''}`} aria-pressed={mh.includes(c)} onClick={() => toggle(c)}>{c}</button>)}
                  </div>
                  <input className="form-control form-control-sm" placeholder="Allergies (e.g. penicillin, anesthesia)" value={allergy} onChange={(e) => setAllergy(e.target.value)} />
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="col-lg-4">
          <div className="card bk-summary mb-0">
            <div className="bk-sum-head">Your appointment</div>
            <div className="card-body">
              <div className={`bk-sum-row ${date ? 'on' : ''}`}><CalendarDays size={18} /><span><small>Date</small><b key={date}>{date ? longDate(date) : 'Choose a day'}</b></span></div>
              <div className={`bk-sum-row ${time ? 'on' : ''}`}><Clock size={18} /><span><small>Time</small><b key={time}>{time ? fmtTime(time) : 'Choose a time'}</b></span></div>
              <div className="bk-sum-row on">{reason === 'Cleaning' ? <Sparkles size={18} /> : <Stethoscope size={18} />}<span><small>Reason</small><b key={reason}>{reason}</b></span></div>
              {err && <div className="alert alert-danger py-2 small mt-3 mb-0">{err}</div>}
              <button className={`btn btn-success w-100 py-2 mt-3 btn-shine ${time ? '' : 'opacity-75'}`} onClick={confirm}>Confirm Booking</button>
              <div className="small text-muted text-center mt-2">A reminder is sent one day before.</div>
            </div>
          </div>
        </div>
      </div>
      {/* phones: a bar fixed at the bottom of the screen with the choice and the Confirm button */}
      {!done && createPortal(
        <div className="bk-mobilebar">
          <div className="bk-sum-mobile"><CalendarDays size={15} /> {date ? shortDate(date) : 'Choose a day'} · <Clock size={15} /> {time ? fmtTime(time) : 'Choose a time'} · {reason}</div>
          {err && <div className="text-danger small text-center fw-600 mt-1">{err}</div>}
          <button className="btn btn-success w-100 py-2 mt-2 btn-shine" onClick={confirm}>Confirm Booking</button>
        </div>, document.body)}
    </div>
  )
}

export function MyAppointments() {
  const { user, appointments, treatments, reviews, updateAppointment, TODAY } = useStore()
  const [cancel, setCancel] = useState(null)
  const [rate, setRate] = useState(null)
  const reviewOf = (a) => reviews.find((r) => r.appointmentId === a.id)
  const rateCell = (a, phone) => {
    if (a.status !== 'done') return null
    const r = reviewOf(a)
    if (r) return <span className="small text-muted d-inline-flex align-items-center gap-1"><Stars value={r.rating} size={14} /> Thanks!</span>
    return <button className={`btn btn-sm btn-rate ${phone ? 'w-100 mt-2' : ''}`} onClick={() => setRate(a)}><Star size={13} /> Rate your visit</button>
  }
  const [edit, setEdit] = useState(null)
  const [msg, setMsg] = useState('')
  const mine = appointments.filter((a) => a.patientId === user.patientId)
    .sort((a, b) => {
      const up = (x) => x.status === 'booked' && x.date >= TODAY
      if (up(a) !== up(b)) return up(a) ? -1 : 1
      return up(a) ? (a.date + a.time).localeCompare(b.date + b.time) : (b.date + b.time).localeCompare(a.date + a.time)
    })
  const price = (a) => {
    if (a.status !== 'done') return '—'
    const t = treatments.filter((x) => x.patientId === a.patientId && x.date === a.date).reduce((s, x) => s + x.price, 0)
    return t ? `$${t}` : '—'
  }
  const canChange = (a) => a.status === 'booked' && a.date >= TODAY
  const [tab, setTab] = useState('upcoming')
  const isUp = (a) => (a.status === 'booked' || a.status === 'inclinic') && a.date >= TODAY
  const upcoming = mine.filter(isUp)
  const past = mine.filter((a) => !isUp(a))
  const next = upcoming[0]
  const list = (tab === 'upcoming' ? upcoming.slice(1) : past)
  const inDays = (d) => { const n = Math.round((parse(d) - parse(TODAY)) / 86400000); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days` }
  const mon = (d) => parse(d).toLocaleString('en', { month: 'short' })
  const label = { booked: 'Booked', inclinic: 'In clinic', done: 'Done', cancelled: 'Cancelled' }

  return (
    <div className="container py-4 ma-page">
      <div className="d-flex justify-content-between align-items-center mb-3 gap-2">
        <h1 className="fs-3 fw-bold mb-0 bk-title">My Appointments</h1>
        <Link to="/book" className="btn btn-success btn-shine">+ Book New</Link>
      </div>
      {msg && <div className="alert alert-success py-2">{msg}</div>}

      {next ? (
        <div className="ma-next mb-4">
          <div className="ma-next-date"><b>{next.date.slice(8, 10)}</b><span>{mon(next.date)}</span></div>
          <div className="ma-next-info">
            <span className="ma-chip">{inDays(next.date)}</span>
            <div className="ma-next-title">Your next visit</div>
            <div className="ma-next-sub">{longDate(next.date)} · {fmtTime(next.time)} · {next.reason}</div>
          </div>
          {canChange(next) && <div className="ma-next-actions">
            <button className="btn btn-light btn-sm" onClick={() => setEdit(next)}><Pencil size={13} /> Edit</button>
            <button className="btn btn-outline-light btn-sm" onClick={() => setCancel(next)}><X size={13} /> Cancel</button>
          </div>}
          <span className="ma-blob" />
        </div>
      ) : (
        <div className="ma-empty mb-4"><Sparkles size={22} /> <span>No upcoming visit. <Link to="/book">Book your next check-up →</Link></span></div>
      )}

      <div className="ap-seg mb-3" style={{ '--n': 2, '--i': tab === 'upcoming' ? 0 : 1, maxWidth: 360 }}>
        <span className="ap-seg-pill" />
        <button className={tab === 'upcoming' ? 'on' : ''} onClick={() => setTab('upcoming')}>Upcoming ({upcoming.length})</button>
        <button className={tab === 'past' ? 'on' : ''} onClick={() => setTab('past')}>Past ({past.length})</button>
      </div>

      <div className="d-flex flex-column gap-2">
        {list.map((a, i) => (
          <div key={`${tab}-${a.id}`} className={`ma-row ${a.status}`} style={{ '--d': `${Math.min(i, 8) * 0.06}s` }}>
            <div className="ap-date"><b>{a.date.slice(8, 10)}</b><span>{mon(a.date)}</span></div>
            <div className="ma-what">
              <div className="fw-bold">{fmtTime(a.time)} · {a.reason}</div>
              <div className="small text-muted">{shortDate(a.date)}{price(a) !== '—' && ` · ${price(a)}`}</div>
            </div>
            <span className={`ap-status ${a.status}`}><span className="dot" /><span className="dash-status">{label[a.status]}</span></span>
            <div className="ma-act">
              {canChange(a) ? <>
                <button className="btn btn-sm btn-outline-primary" onClick={() => setEdit(a)}><Pencil size={13} /> Edit</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => setCancel(a)}><X size={13} /> Cancel</button>
              </> : rateCell(a)}
            </div>
          </div>
        ))}
        {list.length === 0 && <div className="text-center text-muted py-4">{tab === 'upcoming' ? (next ? 'No other upcoming visits.' : 'Nothing booked yet.') : 'No past visits yet.'}</div>}
      </div>

      {cancel && (
        <Modal title="Cancel appointment?" onClose={() => setCancel(null)} footer={<>
          <button className="btn btn-secondary px-4" onClick={() => setCancel(null)}>No</button>
          <button className="btn btn-danger" onClick={async () => { const r = await updateAppointment(cancel.id, { status: 'cancelled' }); setMsg(r.error || `Your appointment on ${longDate(cancel.date)} was cancelled.`); setCancel(null) }}>Yes, cancel</button>
        </>}>
          <p className="mb-0 text-muted">{longDate(cancel.date)} at {fmtTime(cancel.time)}. This time will be free for other patients.</p>
        </Modal>
      )}
      {rate && <RateModal a={rate} onClose={() => setRate(null)} onSaved={() => { setMsg('Thank you! Your review was sent to the doctor.'); setRate(null) }} />}
      {edit && <EditModal a={edit} onClose={() => setEdit(null)} onSaved={(t) => { setMsg(t); setEdit(null) }} />}
    </div>
  )
}

function EditModal({ a, onClose, onSaved }) {
  const { updateAppointment } = useStore()
  const [date, setDate] = useState(a.date)
  const [time, setTime] = useState(a.time)
  return (
    <div className="mdl-back" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header px-3 py-2 d-flex justify-content-between"><h5 className="modal-title fs-6 fw-bold">Edit appointment</h5><button className="btn btn-sm border-0" onClick={onClose}><X size={18} /></button></div>
        <div className="modal-body p-3" style={{ background: '#F4F6F9' }}>
          <p className="small text-muted">Now: <b>{longDate(a.date)} at {fmtTime(a.time)}</b>. Choose a new date and a free time.</p>
          <DateTimePicker date={date} setDate={setDate} time={time} setTime={setTime} exceptId={a.id} />
        </div>
        <div className="modal-footer px-3 py-2">
          <button className="btn btn-secondary" onClick={onClose}>Close</button>
          <button className="btn btn-success" disabled={!time} onClick={async () => { const r = await updateAppointment(a.id, { date, time }); onSaved(r.error || `Appointment moved to ${longDate(date)} at ${fmtTime(time)}.`) }}>Save Changes</button>
        </div>
      </div>
    </div>
  )
}

function RateModal({ a, onClose, onSaved }) {
  const { addReview } = useStore()
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [err, setErr] = useState('')
  const words = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']
  const send = async () => {
    if (!rating) return setErr('Please choose from 1 to 5 stars')
    const r = await addReview({ appointmentId: a.id, rating, comment })
    if (r.error) return setErr(r.error)
    onSaved()
  }
  return (
    <Modal title="Rate your visit" onClose={onClose} footer={<>
      <button className="btn btn-secondary" onClick={onClose}>Later</button>
      <button className="btn btn-success px-4" onClick={send}>Send Review</button>
    </>}>
      <p className="small text-muted mb-2">{a.reason} · {longDate(a.date)}</p>
      <div className="text-center my-3">
        <Stars value={rating} size={36} onChange={(n) => { setRating(n); setErr('') }} />
        <div className="small fw-600 mt-1" style={{ minHeight: 20 }}>{words[rating]}</div>
      </div>
      <label className="form-label fw-600 small">Your comment <span className="text-muted fw-normal">(optional)</span></label>
      <textarea className="form-control" rows={3} maxLength={300} placeholder="How was the doctor and the visit?" value={comment} onChange={(e) => setComment(e.target.value)} />
      <div className="small text-muted mt-1">The doctor reads it first, then it can appear on the website.</div>
      {err && <div className="alert alert-danger py-2 small mt-2 mb-0">{err}</div>}
    </Modal>
  )
}

/* ---------------- صفحة حسابي للمريض ----------------
   المريض بيغيّر اسمه وتلفونه وإيميله وصورته.
   بتنحفظ بطلب تعديل الحساب، والدكتور بيشوف الصورة بملف المريض. */
export function MyProfile() {
  const { user, updateUser } = useStore()
  const [f, setF] = useState({ name: user.name, email: user.email, phone: user.phone })
  const [msg, setMsg] = useState(null)
  const [saved, setSaved] = useState(false)
  const file = useRef(null)
  const pick = (e) => {
    const fl = e.target.files[0]; if (!fl) return
    if (!/image\/(png|jpe?g)/.test(fl.type)) return setMsg(['danger', 'Only JPG or PNG'])
    if (fl.size > 2 * 1024 * 1024) return setMsg(['danger', 'The photo is bigger than 2 MB'])
    const r = new FileReader()
    r.onload = async () => { const res = await updateUser({ photo: r.result }); setMsg(res.error ? ['danger', res.error] : ['success', 'Photo updated. Your doctor can see it now.']) }
    r.readAsDataURL(fl)
  }
  const save = async (e) => {
    e.preventDefault()
    const res = await updateUser(f)
    if (res.error) return setMsg(['danger', res.error])
    setMsg(null); setSaved(true); setTimeout(() => setSaved(false), 2000)
  }
  return (
    <div className="container py-4 mp-page">
      <h1 className="fw-bold mb-4 mp-title">My Profile</h1>
      <div className="row g-4">
        <div className="col-lg-4">
          <div className="card pr-card mb-0">
            <div className="pr-cover" />
            <div className="card-body text-center pt-0">
              <button type="button" className="pr-avatar" onClick={() => file.current.click()} aria-label="Change photo">
                <Avatar user={user} size="lg" />
                <span className="pr-cam"><Camera size={18} /></span>
              </button>
              <div className="fw-bold fs-5 mt-2">{user.name}</div>
              <span className="pr-role">Patient</span>
              <input type="file" ref={file} accept="image/png,image/jpeg" hidden onChange={pick} />
              <div className="d-flex gap-2 justify-content-center flex-wrap mt-3">
                <button className="btn btn-success btn-sm" onClick={() => file.current.click()}><Upload size={14} /> Change Photo</button>
                <button className="btn btn-outline-danger btn-sm" disabled={!user.photo} onClick={async () => { await updateUser({ photo: null }); setMsg(['success', 'Photo removed']) }}><Trash2 size={14} /> Remove</button>
              </div>
              <div className="small text-muted mt-2">JPG or PNG · max 2 MB</div>
              {msg && <div className={`alert alert-${msg[0]} py-1 small mt-2 mb-0`}>{msg[1]}</div>}
            </div>
          </div>
        </div>
        <div className="col-lg-8">
          <div className="card mb-0 pr-in">
            <div className="card-header"><User size={17} /> My details</div>
            <form className="card-body" onSubmit={save}>
              <div className="row g-3">
                <div className="col-md-6"><label className="form-label small fw-600">Full name</label><div className="icon-field"><User size={16} /><input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div></div>
                <div className="col-md-6"><label className="form-label small fw-600">Phone</label><div className="icon-field"><Phone size={16} /><input className="form-control" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div></div>
                <div className="col-12"><label className="form-label small fw-600">Email</label><div className="icon-field"><Mail size={16} /><input className="form-control" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div></div>
              </div>
              <button className={`btn btn-success mt-3 ${saved ? 'btn-saved' : ''}`}>{saved ? <><CheckCircle2 size={16} /> Saved</> : 'Save Changes'}</button>
              <div className="small text-muted mt-2">Your doctor sees your name, phone and photo in your patient file.</div>
            </form>
          </div>
          {/* لون التطبيق: بينحفظ بحساب المريض متل لون الداشبورد */}
          <div className="card mt-4 mb-0 pr-in">
            <div className="card-header"><Sparkles size={17} /> App colour</div>
            <div className="card-body">
              <div className="pt-swatches">
                {Object.entries(PATIENT_THEMES).map(([k, [label, a, b]]) => {
                  const on = (PATIENT_THEMES[user.theme] ? user.theme : 'ocean') === k
                  return (
                    <button key={k} type="button" className={`pt-swatch ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => updateUser({ theme: k })}>
                      <span className="pt-dot" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>{on && <CheckCircle2 size={16} />}</span>
                      <span>{label}</span>
                    </button>
                  )
                })}
              </div>
              <div className="small text-muted mt-2">Changes the colour of your pages. Saved with your account.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

