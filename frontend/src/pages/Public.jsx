import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, User, Phone, Clock, MapPin, MailCheck, Navigation, Stethoscope, Sparkles, ShieldCheck, Smile, ArrowRight, MessageCircle } from 'lucide-react'
import { useStore } from '../store'
import { ToothIcon, Stars } from '../components/ui'
import { initials } from '../utils'
import { api, useServer as serverOn } from '../api'

// Adds the "in" class to every .reveal element inside `ref` when it scrolls into view (once).
function useReveal(ref) {
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const els = root.querySelectorAll('.reveal')
    if (!('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('in')); return }
    root.classList.add('reveal-ready')
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [ref])
}

// The services shown on the home page: 4 groups that cover everything the doctor does
const SERVICES = [
  [Stethoscope, 'General Care', 'Check-ups, cleaning and x-rays to keep your smile healthy.'],
  [ShieldCheck, 'Restorative', 'Fillings, root canals, crowns and implants.'],
  [Sparkles, 'Cosmetic', 'Whitening, veneers and smile design.'],
  [Smile, 'Orthodontics', 'Braces for teens and adults, step by step.'],
]

export function Home() {
  const { user, workingHours, reviews, publicReviews, patientOf, useServer } = useStore()
  const nav = useNavigate()
  const page = useRef(null)
  const shownReviews = (useServer ? publicReviews : reviews).filter((r) => r.visible)
  const avg = shownReviews.length ? shownReviews.reduce((s, r) => s + r.rating, 0) / shownReviews.length : 0
  useReveal(page)
  const fmt = (d) => `${d.from.replace(/^0/, '')} – ${d.to.replace(/^0/, '')}`
  const sat = workingHours[5], sun = workingHours[6], mon = workingHours[0]
  const [videoOk, setVideoOk] = useState(true)
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const base = import.meta.env.BASE_URL
  const toServices = (e) => { e.preventDefault(); document.getElementById('visit').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' }) }
  const hours = [
    ['Mon – Fri', mon],
    ['Saturday', sat],
    ['Sunday', sun],
  ]
  const CLINIC = { street: 'Hamra Street, Bliss Building, 2nd floor', city: 'Beirut, Lebanon', phone: '71209979', email: 'dentalclinic.booking@gmail.com' }
  const mapsUrl = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Hamra Street, Beirut, Lebanon')
  return (
    <div ref={page} className="home-plain">
      <section className="hero hero-video" id="about">
        <div className="hero-media" aria-hidden="true">
          {videoOk && (
            <video className="hero-bg" src={`${base}hero.mp4`} poster={`${base}hero-poster.jpg`}
              autoPlay={!reduceMotion} muted loop playsInline preload="auto" onError={() => setVideoOk(false)} />
          )}
        </div>
        <div className="hero-overlay" />
        <div className="container position-relative">
          <div className="hero-text">
            <h1 className="anim-up" style={{ '--d': '.12s' }}>Your Smile, <span className="hl">Our Care</span></h1>
            <p className="fs-5 mb-4 anim-up" style={{ '--d': '.28s' }}>Book your dental appointment online, anytime.</p>
            <div className="d-flex flex-wrap gap-2 anim-up" style={{ '--d': '.44s' }}>
              <button className="btn btn-warning px-4 py-2 fw-600 btn-shine" onClick={() => nav(user?.role === 'patient' ? '/book' : '/login')}>Book Now</button>
            </div>
          </div>
        </div>
        <a href="#visit" className="scroll-cue" onClick={toServices} aria-label="Scroll to location and hours"><span /></a>
      </section>

      <section className="container py-5 sv-section" id="services">
        <div className="text-center mb-4 reveal">
          <h2 className="fw-bold fs-3 mb-1">Our Services</h2>
        </div>
        <div className="sv-grid">
          {SERVICES.map(([Icon, title, text], i) => (
            <div key={title} className="sv-card reveal" style={{ transitionDelay: `${i * 0.07}s` }}>
              <span className="sv-icon"><Icon size={22} /></span>
              <div className="sv-title">{title}</div>
              <div className="sv-text">{text}</div>
              <Icon className="sv-bg" size={110} strokeWidth={1} aria-hidden="true" />
            </div>
          ))}
        </div>
        {(!user || user.role === 'patient') && (
          <button type="button" className="sv-more reveal" onClick={() => window.dispatchEvent(new Event('open-chat'))}><MessageCircle size={17} /> Have a question? Chat with us</button>
        )}
      </section>

      <section className="container py-5" id="visit">
        <div className="text-center mb-4 reveal">
          <h2 className="fw-bold fs-3 mb-1">Visit the Clinic</h2>
        </div>
        <div className="visit">
          <div className="visit-info">
            <div className="v-block lift reveal from-left" style={{ '--d': '0s' }}>
              <div className="v-title"><span className="icon-bubble sm"><Clock size={16} /></span> Working Hours</div>
              {hours.map(([label, d]) => (
                <div key={label} className={`hours-row ${d.open ? '' : 'text-danger'}`}>
                  <span>{label}</span><span className="fw-600">{d.open ? fmt(d) : 'Closed'}</span>
                </div>
              ))}
            </div>
            <div className="v-block lift reveal from-left" style={{ '--d': '.2s' }}>
              <div className="v-title"><span className="icon-bubble sm"><Phone size={16} /></span> Contact</div>
              <div className="hours-row"><span>Phone</span><span className="fw-600 user-select-all">{CLINIC.phone}</span></div>
              <div className="hours-row"><span>Email</span><span className="fw-600 user-select-all">{CLINIC.email}</span></div>
            </div>
          </div>
          <a className="visit-map reveal from-right" style={{ '--d': '.4s' }} href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Open the clinic location in Google Maps">
            <ClinicMap />
            <div className="map-card">
              <span className="icon-bubble sm"><MapPin size={16} /></span>
              <span style={{ minWidth: 0 }}><span className="d-block fw-bold">{CLINIC.street}</span><span className="d-block small text-muted">{CLINIC.city}</span></span>
              <span className="map-go"><Navigation size={15} /> Directions</span>
            </div>
          </a>
        </div>
        {shownReviews.length > 0 && (
          <div className="testimonials" aria-label="What our patients say">
            <div className="text-center mb-3">
              <h2 className="fw-bold fs-3 mb-1">What our patients say</h2>
              <div className="d-inline-flex align-items-center gap-2 text-muted">
                <Stars value={avg} size={18} /> <b className="text-body">{avg.toFixed(1)}</b>
              </div>
            </div>
            <div className={`t-viewport ${shownReviews.length > 2 ? 'moving' : ''}`}>
              <div className="t-track">
                {(shownReviews.length > 2 ? [...shownReviews, ...shownReviews] : shownReviews).map((r, i) => {
                  const name = r.name || patientOf(r.patientId).name
                  return (
                    <figure className="t-card" key={r.id + '-' + i} aria-hidden={i >= shownReviews.length || undefined}>
                      <Stars value={r.rating} size={16} />
                      <blockquote className="mb-3 mt-2">“{r.comment || 'Great visit, thank you!'}”</blockquote>
                      <figcaption className="d-flex align-items-center gap-2">
                        <span className="t-av">{initials(name)}</span>
                        <span><span className="d-block fw-600">{name.split(' ')[0]} {name.split(' ')[1]?.[0] ? name.split(' ')[1][0] + '.' : ''}</span><span className="d-block small text-muted">Patient</span></span>
                      </figcaption>
                    </figure>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      <footer className="site-footer">
        <div className="container ft-row">
          <div className="ft-brand"><ToothIcon size={18} /> Dental Clinic · Your smile is in good hands</div>
        </div>
      </footer>
    </div>
  )
}

function AuthHead({ sub }) {
  return (
    <div className="text-center mb-3">
      <Link to="/" className="logo-circle mb-2"><ToothIcon size={26} color="#fff" /></Link>
      <h1 className="fs-4 fw-bold text-navy mb-0">Dental Clinic</h1>
      <div className="text-muted small">{sub}</div>
    </div>
  )
}

const Field = ({ icon: Icon, ...p }) => (
  <div className="input-group mb-3">
    <input className="form-control" {...p} />
    <span className="input-group-text"><Icon size={16} /></span>
  </div>
)

export function Login() {
  const { login } = useStore()
  const nav = useNavigate()
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')
  const [remember, setRemember] = useState(false)
  const [busy, setBusy] = useState(false)
  const go = async (e, p) => {
    setBusy(true); setErr('')
    const r = await login(e, p, remember)
    setBusy(false)
    if (r.needsVerify) return nav('/verify')
    if (r.error) return setErr(r.error)
    nav(r.user.role === 'patient' ? '/book' : '/staff')
  }
  return (
    <>
      <AuthHead sub="Welcome back" />
      <div className="auth-card">
        <p className="text-center text-muted small">Sign in to start your session</p>
        <form onSubmit={(e) => { e.preventDefault(); if (!email || !pass) return setErr('Please fill in email and password'); go(email, pass) }}>
          <Field icon={Mail} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field icon={Lock} type="password" placeholder="Password" value={pass} onChange={(e) => setPass(e.target.value)} />
          {err && <div className="alert alert-danger py-2 small fw-600">{err}</div>}
          <div className="d-flex justify-content-between align-items-center mb-3">
            <label className="form-check small mb-0"><input type="checkbox" className="form-check-input" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me</label>
            <button className="btn btn-primary px-4" disabled={busy}>{busy ? 'Signing in…' : 'Sign In'}</button>
          </div>
        </form>
        <div className="small"><Link to="/forgot">I forgot my password</Link></div>
        <div className="small"><Link to="/register">Register a new account</Link></div>
      </div>
    </>
  )
}

export function Register() {
  const { register } = useStore()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '', password2: '', agree: false })
  const [err, setErr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!f.name || !f.email || !f.phone || !f.password) return setErr('Please fill in all the fields')
    if (f.password.length < 6) return setErr('Password must be at least 6 characters')
    if (f.password !== f.password2) return setErr('Passwords do not match')
    if (!f.agree) return setErr('Please agree to the terms')
    setBusy(true); setErr('')
    const r = await register(f)
    setBusy(false)
    if (r.error) return setErr(r.error)
    nav('/verify')
  }
  return (
    <>
      <AuthHead sub="Join us for a brighter smile" />
      <div className="auth-card">
        <p className="text-center text-muted small">Register a new account</p>
        <form onSubmit={submit}>
          <Field icon={User} placeholder="Full name" value={f.name} onChange={set('name')} />
          <Field icon={Mail} type="email" placeholder="Email" value={f.email} onChange={set('email')} />
          <Field icon={Phone} placeholder="Phone number" value={f.phone} onChange={set('phone')} />
          <Field icon={Lock} type="password" placeholder="Password" value={f.password} onChange={set('password')} />
          <Field icon={Lock} type="password" placeholder="Retype password" value={f.password2} onChange={set('password2')} />
          {err && <div className="alert alert-danger py-2 small fw-600">{err}</div>}
          <div className="d-flex justify-content-between align-items-center mb-3">
            <label className="form-check small mb-0"><input type="checkbox" className="form-check-input" checked={f.agree} onChange={set('agree')} /> I agree to the terms</label>
            <button className="btn btn-primary px-4">Register</button>
          </div>
        </form>
        <div className="small"><Link to="/login">I already have an account</Link></div>
      </div>
    </>
  )
}

// صفحة "نسيت كلمة السر": خطوتين بنفس الصفحة
// 1. المريض بيكتب إيميله -> منبعتلو كود
// 2. بيكتب الكود وكلمة السر الجديدة مرّتين -> منغيّرها، ومنرجّعو عالـ Login
export function Forgot() {
  const nav = useNavigate()
  const [step, setStep] = useState(1)
  const [f, setF] = useState({ email: '', code: '', password: '', password2: '' })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  // الخطوة 1: بعت الكود
  const sendCode = async (e) => {
    e?.preventDefault()
    if (!f.email) return setMsg(['danger', 'Please write your email'])
    if (!serverOn) return setMsg(['danger', 'This needs the server to be running'])
    setBusy(true); setMsg(null)
    try {
      await api('/auth/forgot', { method: 'POST', body: { email: f.email } })
      setStep(2); setMsg(['success', 'If this email has an account, we sent it a 6-digit code.'])
    } catch (er) { setMsg(['danger', er.message]) }
    setBusy(false)
  }

  // الخطوة 2: غيّر كلمة السر (نفس فحوصات صفحة Register)
  const reset = async (e) => {
    e.preventDefault()
    if (!/^\d{6}$/.test(f.code)) return setMsg(['danger', 'Please write the 6-digit code'])
    if (f.password.length < 6) return setMsg(['danger', 'Password must be at least 6 characters'])
    if (f.password !== f.password2) return setMsg(['danger', 'Passwords do not match'])
    setBusy(true); setMsg(null)
    try {
      await api('/auth/reset', { method: 'POST', body: { email: f.email, code: f.code, password: f.password } })
      setMsg(['success', 'Your password was changed. You can sign in now.'])
      setTimeout(() => nav('/login'), 1800)
    } catch (er) { setMsg(['danger', er.message]) }
    setBusy(false)
  }

  return (
    <>
      <AuthHead sub="Reset your password" />
      <div className="auth-card">
        {step === 1 ? (
          <form onSubmit={sendCode}>
            <p className="text-center text-muted small">Write the email of your account and we will send you a code</p>
            <Field icon={Mail} type="email" placeholder="Email" value={f.email} onChange={set('email')} />
            {msg && <div className={`alert alert-${msg[0]} py-2 small fw-600`}>{msg[1]}</div>}
            <button className="btn btn-primary w-100 mb-3" disabled={busy}>{busy ? 'Sending…' : 'Send code'}</button>
          </form>
        ) : (
          <form onSubmit={reset}>
            <p className="text-center text-muted small">We sent a code to <b>{f.email}</b>. It is valid for 10 minutes.</p>
            <Field icon={MailCheck} inputMode="numeric" maxLength={6} placeholder="6-digit code" value={f.code} onChange={set('code')} />
            <Field icon={Lock} type="password" placeholder="New password" value={f.password} onChange={set('password')} />
            <Field icon={Lock} type="password" placeholder="Retype new password" value={f.password2} onChange={set('password2')} />
            {msg && <div className={`alert alert-${msg[0]} py-2 small fw-600`}>{msg[1]}</div>}
            <button className="btn btn-primary w-100 mb-3" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</button>
            <div className="small text-center mb-2">Didn't get the code? <a href="#" onClick={(e) => { e.preventDefault(); sendCode() }}>Send again</a></div>
          </form>
        )}
        <div className="small"><Link to="/login">Back to sign in</Link></div>
      </div>
    </>
  )
}

export function Verify() {
  const { pendingEmail, verify, resendCode } = useStore()
  const nav = useNavigate()
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [secs, setSecs] = useState(582)
  const [msg, setMsg] = useState(null)
  const refs = useRef([])
  useEffect(() => { const t = setInterval(() => setSecs((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(t) }, [])
  const put = (i, v) => {
    if (v.length > 1) { // paste
      const d = v.replace(/\D/g, '').slice(0, 6).split('')
      const next = [...code]; d.forEach((c, j) => { if (i + j < 6) next[i + j] = c }); setCode(next)
      refs.current[Math.min(5, i + d.length)]?.focus(); return
    }
    if (v && !/\d/.test(v)) return
    const next = [...code]; next[i] = v; setCode(next)
    if (v && i < 5) refs.current[i + 1].focus()
  }
  const submit = async (e) => {
    e.preventDefault()
    if (secs === 0) return setMsg(['danger', 'The code has expired. Press Resend code.'])
    const r = await verify(code.join(''))
    if (r.error) return setMsg(['danger', r.error])
    nav('/book')
  }
  return (
    <>
      <AuthHead sub="Almost there!" />
      <div className="auth-card text-center">
        <span className="icon-bubble mb-2" style={{ width: 56, height: 56 }}><MailCheck size={26} /></span>
        <h2 className="fs-5 fw-bold">Verify your email</h2>
        <p className="text-muted small">We sent a 6-digit code to <b>{pendingEmail || 'your email'}</b></p>
        <form onSubmit={submit}>
          <div className="d-flex justify-content-center gap-2 mb-2">
            {code.map((c, i) => (
              <input key={i} ref={(el) => (refs.current[i] = el)} className="code-box" inputMode="numeric" value={c}
                onChange={(e) => put(i, e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Backspace' && !code[i] && i > 0) refs.current[i - 1].focus() }} />
            ))}
          </div>
          <div className="small text-muted mb-3">The code expires in <b className={secs < 60 ? 'text-danger' : ''}>{String(Math.floor(secs / 60)).padStart(2, '0')}:{String(secs % 60).padStart(2, '0')}</b></div>
          {msg && <div className={`alert alert-${msg[0]} py-2 small`}>{msg[1]}</div>}
          <button className="btn btn-primary w-100 mb-3">Verify</button>
        </form>
        <div className="small">Didn't get the code? <a href="#" onClick={(e) => { e.preventDefault(); setSecs(600); setCode(['', '', '', '', '', '']); resendCode(); setMsg(['success', 'A new code was sent.']) }}>Resend code</a></div>
      </div>
    </>
  )
}

// A drawn map of the clinic area (no outside map service needed). Clicking it opens Google Maps.
function ClinicMap() {
  return (
    <svg className="map-svg" viewBox="0 0 600 380" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="600" height="380" fill="#EAF1FB" />
      <path d="M0 300 C120 280 200 330 330 310 S520 270 600 290 V380 H0Z" fill="#CFE3F7" />
      <path d="M-10 300 C120 280 200 330 330 310 S520 270 610 290" stroke="#B9D5F2" strokeWidth="3" fill="none" />
      <g fill="#DDE8F5">
        <rect x="30" y="30" width="110" height="70" rx="8" /><rect x="170" y="30" width="140" height="70" rx="8" /><rect x="340" y="30" width="90" height="70" rx="8" /><rect x="460" y="30" width="120" height="70" rx="8" />
        <rect x="30" y="130" width="110" height="110" rx="8" /><rect x="340" y="130" width="90" height="50" rx="8" /><rect x="460" y="130" width="120" height="110" rx="8" />
        <rect x="340" y="200" width="90" height="40" rx="8" />
      </g>
      <rect x="170" y="130" width="140" height="110" rx="10" fill="#D5EEDC" />
      <circle cx="205" cy="165" r="12" fill="#BFE3CA" /><circle cx="265" cy="200" r="16" fill="#BFE3CA" /><circle cx="230" cy="215" r="9" fill="#BFE3CA" />
      <g stroke="#fff" strokeLinecap="round">
        <path d="M0 115 H600" strokeWidth="16" /><path d="M155 0 V280" strokeWidth="12" /><path d="M325 0 V300" strokeWidth="12" /><path d="M445 0 V280" strokeWidth="12" />
        <path d="M0 255 C150 250 300 262 600 245" strokeWidth="14" />
      </g>
      <path d="M0 115 H600" stroke="#F6C453" strokeWidth="3" strokeDasharray="14 10" opacity=".7" />
      <text x="40" y="111" fontSize="11" fill="#6B7A90" fontFamily="inherit" fontWeight="600">HAMRA STREET</text>
      <text x="200" y="190" fontSize="10" fill="#5E8C6E" fontFamily="inherit">Park</text>
      <g transform="translate(385 112)">
        <circle r="26" fill="#0D6EFD" opacity=".18" className="map-pulse" />
        <path d="M0 -46 C-15 -46 -24 -35 -24 -22 C-24 -6 0 12 0 12 C0 12 24 -6 24 -22 C24 -35 15 -46 0 -46Z" fill="#0D6EFD" stroke="#fff" strokeWidth="3" />
        <path d="M0 -33c-2-2-5-2.6-7-1.6-2.6 1.3-2.8 4.6-1.6 7.8.8 2.2 1.3 3.6 1.6 6 .3 2.6 1 5 2.8 5 1.7 0 1.8-3.2 2.4-5.2.4-1.4.8-2 1.8-2s1.4.6 1.8 2c.6 2 .7 5.2 2.4 5.2 1.8 0 2.5-2.4 2.8-5 .3-2.4.8-3.8 1.6-6 1.2-3.2 1-6.5-1.6-7.8-2-1-5-.4-7 1.6Z" fill="#fff" />
      </g>
    </svg>
  )
}