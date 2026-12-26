import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, Link, Outlet, useNavigate, Navigate, useLocation } from 'react-router-dom'
import {
  Menu, Bell, LayoutGrid, CalendarDays, List, Users, BellRing, CreditCard, LogOut,
  FileText, BarChart3, Clock, ChevronRight, UserPlus, MessageCircle, UserCircle, Star, Home, CalendarPlus, CalendarCheck,
} from 'lucide-react'
import { useStore } from '../store'
import { ToothIcon, Avatar } from './ui'
import ChatWidget from './ChatWidget'

export function Footer() {
  return <footer className="site-footer"><span className="ft-brand"><ToothIcon size={15} /> Dental Clinic</span> · Your Smile, Our Care</footer>
}

export function SiteNav() {
  const { user, logout } = useStore()
  const nav = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const patient = user?.role === 'patient'
  const links = patient
    ? [['/', 'Home'], ['/book', 'Book Appointment'], ['/my-appointments', 'My Appointments'], ['/my-profile', 'My Profile']]
    : []
  return (
    <nav className={`site-nav ${scrolled ? 'scrolled' : ''} ${patient ? 'with-tabs' : ''}`}>
      <div className="container d-flex align-items-center flex-wrap column-gap-3">
        <Link to="/" className="brand py-2 me-lg-4"><ToothIcon size={24} /> Dental Clinic</Link>
        {links.length > 0 && (
          <ul className="navbar-nav flex-row nav-scroll order-last order-lg-0 w-100 w-lg-auto me-lg-auto">
            {links.map(([to, label]) => (
              <li key={to}><NavLink end className="nav-link" to={to}>{label}</NavLink></li>
            ))}
          </ul>
        )}
        <div className="d-flex align-items-center gap-2 py-2 ms-auto">
          {patient ? (
            <>
              <Link to="/my-profile" className="nav-me" title="My Profile"><Avatar user={user} /><span className="fw-600 me-1 d-none d-sm-inline">{user.name.split(' ')[0]}</span></Link>
              <button className="btn btn-outline-primary btn-sm px-3" onClick={() => { logout(); nav('/') }}>Logout</button>
            </>
          ) : user ? (
            <Link className="btn btn-primary btn-sm px-3" to="/staff">Go to dashboard</Link>
          ) : (
            <>
              <Link className="btn btn-outline-primary btn-sm px-3" to="/login">Login</Link>
              <Link className="btn btn-primary btn-sm px-3" to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
      {/* التلفون: شريط ثابت تحت متل التطبيقات، للمريض بس */}
      {patient && createPortal(
        <div className="tabbar" role="navigation" aria-label="Main">
          {[['/', 'Home', Home], ['/book', 'Book', CalendarPlus], ['/my-appointments', 'Visits', CalendarCheck], ['/my-profile', 'Profile', UserCircle]].map(([to, label, Icon]) => (
            <NavLink key={to} end to={to} className="tab"><span className="tab-ic"><Icon size={21} /></span><span>{label}</span></NavLink>
          ))}
        </div>, document.body)}
    </nav>
  )
}

// ألوان صفحات المريض: الكلاسيك أزرق وبنفسجي، والباقي من ألوان الداشبورد
export const PATIENT_THEMES = { ocean: ['Classic', '#0D6EFD', '#6610F2'], royal: ['Royal', '#4F46E5', '#A855F7'], sky: ['Sky', '#0EA5E9', '#6366F1'], aurora: ['Aurora', '#0D9488', '#8B5CF6'], emerald: ['Emerald', '#059669', '#0891B2'], forest: ['Forest', '#16A34A', '#65A30D'] }

// لون الصفحات: الزائر (بلا حساب) بيشوف Emerald، وكل حساب بياخد اللون يلّي اختاره
function useColours(user) {
  useEffect(() => {
    const key = user ? user.theme : 'emerald'
    const t = key !== 'ocean' && PATIENT_THEMES[key]
    const root = document.documentElement.style
    if (t) { root.setProperty('--p1', t[1]); root.setProperty('--p2', t[2]) } else { root.removeProperty('--p1'); root.removeProperty('--p2') }
  }, [user?.role, user?.theme])
}

export function PublicLayout() {
  const { user } = useStore()
  useColours(user)
  const loc = useLocation()
  return (
    <div className="d-flex flex-column min-vh-100" style={{ overflowX: 'clip' }}>
      <SiteNav />
      <div className={`flex-grow-1 ${loc.pathname === "/" ? "" : "page-in"}`} key={loc.pathname}><Outlet /></div>
      {(!user || user.role === 'patient') && <ChatWidget />}
    </div>
  )
}

export function PatientOnly() {
  const { user } = useStore()
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== 'patient') return <Navigate to="/staff" replace />
  return <Outlet />
}

export function AuthLayout() {
  const { user } = useStore()
  useColours(user) // صفحات Login و Register بنفس لون الزائر
  return (
    <div className="auth-wrap">
      <span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><span className="blob b4" /><span className="blob b5" />
      <div className="auth-box"><Outlet /></div>
    </div>
  )
}

// [sidebar top, sidebar bottom, accent]
// Each theme is two colours that blend: [sidebar top, sidebar bottom, colour 1, colour 2]
export const THEMES = {
  ocean: ['#0B3B8C', '#0B5E73', '#2563EB', '#06B6D4'],
  royal: ['#2A1B6E', '#4C1D95', '#4F46E5', '#A855F7'],
  sky: ['#0C4A6E', '#312E81', '#0EA5E9', '#6366F1'],
  aurora: ['#134E4A', '#3B0764', '#0D9488', '#8B5CF6'],
  emerald: ['#064E3B', '#134E4A', '#059669', '#0891B2'],
  forest: ['#14532D', '#365314', '#16A34A', '#65A30D'],
}
export const themeOf = (key) => THEMES[key] || THEMES.ocean

const MENUS = {
  secretary: [
    ['/staff', 'Dashboard', LayoutGrid],
    ['/staff/calendar', 'Calendar', CalendarDays],
    ['/staff/appointments', 'Appointments', List],
    ['/staff/patients', 'Patients', Users],
    ['/staff/reminders', 'Reminders', BellRing],
    ['/staff/payments', 'Payments', CreditCard],
    ['/staff/profile', 'My Profile', UserCircle],
  ],
  doctor: [
    ['/staff', 'Dashboard', LayoutGrid],
    ['/staff/calendar', 'Calendar', CalendarDays],
    ['/staff/appointments', 'Appointments', List],
    ['/staff/patients', 'Patients', Users],
    ['/staff/files', 'Patient Files', FileText],
    ['/staff/income', 'Income Report', BarChart3],
    ['/staff/hours', 'Working Hours', Clock],
    ['/staff/secretary', 'Secretary', UserPlus],
    ['/staff/chatbot', 'Chatbot', MessageCircle],
    ['/staff/reviews', 'Reviews', Star],
    ['/staff/profile', 'My Profile', UserCircle],
  ],
}

export function StaffLayout() {
  const { user, logout, appointments, TODAY } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'patient') return <Navigate to="/book" replace />
  const roleLabel = user.role === 'doctor' ? 'Doctor (Admin)' : 'Secretary'
  const [a, b, c1, c2] = themeOf(user.theme)
  const notif = appointments.filter((x) => x.date === TODAY && x.status === 'booked').length
  const toggle = () => (window.innerWidth < 992 ? setOpen(!open) : setCollapsed(!collapsed))

  return (
    <div className={`staff ${open ? 'open' : ''} ${collapsed ? 'collapsed' : ''} ${user.dark ? 'dark' : ''}`}
      style={{ '--side-a': a, '--side-b': b, '--accent': c1, '--accent-2': c2, '--grad': `linear-gradient(135deg, ${c1}, ${c2})` }}>
      <aside className="sidebar">
        <Link to="/staff" className="brand"><span className="b-ic"><ToothIcon size={18} /></span> Dental Clinic</Link>
        <Link to="/staff/profile" className="upanel text-white-50"><Avatar user={user} /> <span className="text-white opacity-75">{roleLabel}</span></Link>
        <nav>
          {MENUS[user.role].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end={to === '/staff'} onClick={() => setOpen(false)}><Icon size={17} /> {label}</NavLink>
          ))}
          <button onClick={() => { logout(); nav('/') }}><LogOut size={17} /> Logout</button>
        </nav>
      </aside>
      <div className="backdrop" onClick={() => setOpen(false)} />
      <div className="main">
        <header className="topbar">
          <button className="icon-btn" onClick={toggle} aria-label="Toggle menu"><Menu size={20} /></button>
          <Link to="/" className="text-secondary">Home</Link>
          <div className="ms-auto d-flex align-items-center gap-3">
            <button className="icon-btn" title={`${notif} appointments waiting today`} onClick={() => nav('/staff/appointments')}>
              <Bell size={19} />{notif > 0 && <span className="badge-dot">{notif}</span>}
            </button>
            <Link to="/staff/profile" className="d-flex align-items-center gap-2 text-reset">
              <Avatar user={user} /><span className="fw-600 d-none d-sm-inline">{roleLabel}</span>
            </Link>
          </div>
        </header>
        <main className="content" key={loc.pathname}><Outlet /></main>
      </div>
    </div>
  )
}

export function PageHeader({ title, crumb, right }) {
  return (
    <div className="content-header">
      <h1>{title}</h1>
      {/* الصفحة اللي إنتِ فيها بلون الداشبورد، والرئيسية رمادي */}
      {right || <div className="crumb">{crumb ? crumb : <><Link to="/staff">Home</Link><ChevronRight size={14} className="crumb-sep" /><span className="crumb-now">{title}</span></>}</div>}
    </div>
  )
}
