import { createContext, useContext, useEffect, useState } from 'react'
import * as start from './data'
import { slotsFor, iso } from './utils'
import { api as callServer, useServer, setToken } from './api'

const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

// Until the backend exists, entered data is kept in this browser only.
// v5: every older copy of test data is removed, so the site starts clean.
const KEY = 'dental-clinic-data-v5'
const SKEY = 'dental-clinic-session'
try {
  ['dental-clinic-data-v2', 'dental-clinic-data-v3', 'dental-clinic-data-v4'].forEach((k) => localStorage.removeItem(k))
  if (!localStorage.getItem(KEY)) { localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY) }
} catch { /* storage blocked */ }
function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} }
}
const saved = load()
// Login session: kept only for this tab, or in the browser when "Remember me" is ticked
function loadSession() {
  try { return JSON.parse(sessionStorage.getItem(SKEY) ?? localStorage.getItem(SKEY)) } catch { return null }
}
function saveSession(id, remember) {
  try {
    sessionStorage.removeItem(SKEY); localStorage.removeItem(SKEY)
    if (id != null) (remember ? localStorage : sessionStorage).setItem(SKEY, JSON.stringify(id))
  } catch { /* storage blocked */ }
}

const nowTime = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }

export function StoreProvider({ children }) {
  const [users, setUsers] = useState(saved.users || start.users)
  const [patients, setPatients] = useState(saved.patients || [])
  const [appointments, setAppointments] = useState(saved.appointments || [])
  const [treatments, setTreatments] = useState(saved.treatments || [])
  const [faqs, setFaqs] = useState(saved.faqs || [])
  const [reviews, setReviews] = useState(saved.reviews || [])
  const [publicReviews, setPublicReviews] = useState([]) // التقييمات الظاهرة بالصفحة الرئيسية من السيرفر
  const [workingHours, setWorkingHours] = useState(saved.workingHours || start.workingHours)
  const [userId, setUserId] = useState(loadSession)
  const [pendingEmail, setPendingEmail] = useState('')
  const [TODAY, setToday] = useState(() => iso(new Date()))
  const [taken, setTaken] = useState({}) // server: booked times of other patients, by date

  // keep "today" correct if the page stays open past midnight
  useEffect(() => {
    const t = setInterval(() => setToday(iso(new Date())), 60000)
    return () => clearInterval(t)
  }, [])

  // Working hours come from MySQL when the server is used
  useEffect(() => {
    if (useServer) callServer('/hours').then(setWorkingHours).catch(() => {})
  }, [])

  // التقييمات الظاهرة بالصفحة الرئيسية، لأي زائر
  const loadPublicReviews = () => { if (useServer) callServer('/reviews/public').then(setPublicReviews).catch(() => {}) }
  useEffect(() => { loadPublicReviews() }, [])

  // أسئلة الشات الظاهرة، لأي زائر
  useEffect(() => { if (useServer) callServer('/chatbot/public').then(setFaqs).catch(() => {}) }, [])

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ users, patients, appointments, treatments, faqs, workingHours, reviews })) } catch { /* storage blocked */ }
  }, [users, patients, appointments, treatments, faqs, workingHours, reviews])

  const user = users.find((u) => u.id === userId) || null

  // Appointments (and, for the staff, the patient list) come from MySQL when the server is used.
  // They load after login, and again whenever the window comes back into focus,
  // so the doctor, the secretary and the patient always see the same thing.
  const loadFromServer = async () => {
    if (!useServer || !user) return
    try {
      if (user.role !== 'patient') {
        const list = await callServer('/patients')
        setPatients((local) => list.map((sp) => {
          const l = local.find((x) => x.id === sp.id) // keep what was typed in this browser (age, notes)
          return { age: '', ...sp, ...(l ? { age: l.age, healthDone: l.healthDone } : {}) } // الملاحظات الطبية من السيرفر
        }))
      }
      setAppointments(await callServer('/appointments'))
      setTreatments(await callServer('/treatments')) // العلاجات والدفع من جدول procedures
      if (user.role === 'doctor') setFaqs(await callServer('/chatbot')) // الدكتورة بتشوف كل الأسئلة، حتى المخبّاية
      if (user.role !== 'secretary') setReviews(await callServer('/reviews')) // الدكتورة بتشوف الكل، والمريض بيشوف تقييماته
    } catch { /* server not reachable: keep what is on screen */ }
  }
  useEffect(() => {
    loadFromServer()
    window.addEventListener('focus', loadFromServer)
    return () => window.removeEventListener('focus', loadFromServer)
  }, [user?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // The server sends the user after login; keep it in the local list so every page works
  const signIn = (u, remember) => {
    setUsers((us) => [...us.filter((x) => x.id !== u.id && x.email.toLowerCase() !== u.email.toLowerCase()), { ...(us.find((x) => x.id === u.id) || {}), ...u }])
    if (u.role === 'patient' && u.patientId) {
      setPatients((ps) => (ps.some((p) => p.id === u.patientId) ? ps : [...ps, { id: u.patientId, name: u.name, phone: u.phone, email: u.email, age: '', gender: '', since: year, notes: '' }]))
    }
    setUserId(u.id); saveSession(u.id, remember)
  }
  const nextId = (arr) => Math.max(0, ...arr.map((x) => x.id)) + 1
  const year = Number(TODAY.slice(0, 4))

  const api = {
    TODAY, nowTime,
    users, patients, appointments, treatments, faqs, workingHours, reviews, publicReviews, user, pendingEmail,

    useServer,

    // All four return a promise. Errors come back as { error } so the pages can show them.
    async login(email, password, remember = false) {
      if (useServer) {
        try {
          const { token, user: u } = await callServer('/auth/login', { method: 'POST', body: { email, password } })
          setToken(token, remember); signIn(u, remember)
          return { user: u }
        } catch (e) {
          if (e.needsVerify) { setPendingEmail(e.email); return { needsVerify: true } }
          return { error: e.message }
        }
      }
      const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase() && x.password === password)
      if (!u) return { error: 'Wrong email or password' }
      setUserId(u.id); saveSession(u.id, remember)
      return { user: u }
    },
    logout() { setUserId(null); saveSession(null); setToken(null) },
    async register({ name, email, phone, password, notes = '' }) {
      if (useServer) {
        try {
          const r = await callServer('/auth/register', { method: 'POST', body: { name, email, phone, password } })
          setPendingEmail(r.email); return {}
        } catch (e) { return { error: e.message } }
      }
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { error: 'This email is already registered' }
      const pid = nextId(patients)
      setPatients((p) => [...p, { id: pid, name, phone, email, age: '', gender: '', since: year, notes }])
      setUsers((us) => [...us, { id: nextId(us), role: 'patient', name, email, phone, password, patientId: pid, is_verified: false }])
      setPendingEmail(email)
      return {}
    },
    async verify(code) {
      if (useServer) {
        try {
          const { token, user: u } = await callServer('/auth/verify', { method: 'POST', body: { email: pendingEmail, code } })
          setToken(token, false); signIn(u, false)
          return {}
        } catch (e) { return { error: e.message } }
      }
      if (code !== '123456') return { error: 'Wrong code. Please try again.' }
      const u = users.find((x) => x.email === pendingEmail)
      if (u) { setUsers((us) => us.map((x) => (x.id === u.id ? { ...x, is_verified: true } : x))); setUserId(u.id); saveSession(u.id, false) }
      return {}
    },
    async resendCode() {
      if (useServer && pendingEmail) await callServer('/auth/resend', { method: 'POST', body: { email: pendingEmail } }).catch(() => {})
    },
    // My Profile: show the change right away, then save it in MySQL. Returns {} or { error }
    async updateUser(patch) {
      const before = user
      setUsers((us) => us.map((u) => (u.id === userId ? { ...u, ...patch } : u)))
      if (!useServer) return {}
      try {
        const u = await callServer('/profile', { method: 'PUT', body: patch })
        setUsers((us) => us.map((x) => (x.id === userId ? { ...x, ...u } : x)))
        return {}
      } catch (e) {
        setUsers((us) => us.map((x) => (x.id === userId ? before : x))) // not saved: put back the old values
        return { error: e.message }
      }
    },
    async createSecretary({ name, email, password }) {
      if (useServer) {
        try {
          const s = await callServer('/users/secretary', { method: 'POST', body: { name, email, password } })
          setUsers((us) => [...us.filter((x) => x.id !== s.id), { ...s, role: 'secretary', phone: '', photo: null, theme: 'ocean', dark: false }])
          return {}
        } catch (e) { return { error: e.message } }
      }
      if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) return { error: 'This email is already used' }
      setUsers((us) => [...us, { id: nextId(us), role: 'secretary', name, email, phone: '', password, photo: null, theme: 'ocean', dark: false }])
      return {}
    },
    async updateSecretary(id, { name, email, password }) {
      if (useServer) {
        try { await callServer(`/users/secretary/${id}`, { method: 'PUT', body: { name, email, password } }) } catch (e) { return { error: e.message } }
      } else if (users.some((u) => u.id !== id && u.email.toLowerCase() === email.toLowerCase())) return { error: 'This email is already used' }
      setUsers((us) => us.map((u) => (u.id === id ? { ...u, name, email, ...(password && !useServer ? { password } : {}) } : u)))
      return {}
    },
    async deleteSecretary(id) {
      if (useServer) {
        try { await callServer(`/users/secretary/${id}`, { method: 'DELETE' }) } catch (e) { return { error: e.message } }
      }
      setUsers((us) => us.filter((u) => u.id !== id))
      return {}
    },
    async loadSecretaries() {
      if (!useServer) return
      const list = await callServer('/users/secretaries').catch(() => null)
      // منشيل كل السكرتيرات القدام ومنحط يلّي رجعوا من السيرفر
      if (list) setUsers((us) => [...us.filter((x) => x.role !== 'secretary'), ...list.map((s) => ({ ...s, role: 'secretary', phone: '', photo: s.photo || null, theme: 'ocean', dark: false }))])
    },

    patientOf: (id) => patients.find((p) => p.id === id) || { id, name: 'Unknown patient', phone: '', email: '' },
    freeSlots(date, exceptId) {
      const busy = [
        ...appointments.filter((a) => a.date === date && a.status !== 'cancelled' && a.id !== exceptId).map((a) => a.time),
        ...(taken[date] || []).filter((t) => t.id !== exceptId).map((t) => t.time), // other patients' times (server)
      ]
      return slotsFor(date, workingHours).map((t) => ({ time: t, free: !busy.includes(t) }))
    },
    // Server: ask which times of this day are already booked (a patient cannot see other patients' appointments)
    async loadTaken(date) {
      if (!useServer || !date) return
      const list = await callServer(`/appointments/taken?date=${date}`).catch(() => null)
      if (list) setTaken((x) => ({ ...x, [date]: list }))
    },
    // Book: returns { appointment } or { error }
    async book({ patientId, date, time, reason }) {
      if (useServer) {
        try {
          const a = await callServer('/appointments', { method: 'POST', body: { patientId, date, time, reason } })
          setAppointments((x) => [...x, a])
          return { appointment: a }
        } catch (e) {
          api.loadTaken(date) // someone may have just taken this time: refresh the free times
          return { error: e.message }
        }
      }
      const a = { id: nextId(appointments), patientId, date, time, reason, status: 'booked' }
      setAppointments((x) => [...x, a])
      return { appointment: a }
    },
    // Change the status, or move to { date, time }. Returns {} or { error }
    async updateAppointment(id, patch) {
      if (useServer) {
        try {
          const a = await callServer(`/appointments/${id}`, { method: 'PATCH', body: patch })
          setAppointments((x) => x.map((y) => (y.id === id ? a : y)))
          return {}
        } catch (e) { return { error: e.message } }
      }
      setAppointments((x) => x.map((a) => (a.id === id ? { ...a, ...patch } : a)))
      return {}
    },
    // Add a patient (the secretary, by phone). Returns { id } or { error }
    async addPatient(p) {
      if (useServer) {
        try {
          const sp = await callServer('/patients', { method: 'POST', body: p })
          setPatients((x) => [...x, { age: '', ...sp }])
          return { id: sp.id }
        } catch (e) { return { error: e.message } }
      }
      const id = nextId(patients)
      setPatients((x) => [...x, { id, age: '', gender: '', since: year, notes: '', ...p }])
      return { id }
    },
    updatePatient(id, patch) { setPatients((x) => x.map((p) => (p.id === id ? { ...p, ...patch } : p))) },
    // الدكتورة بتحفظ الملاحظات الطبية: بيرجّع فاضي إذا زبط، أو رسالة الخطأ
    async saveNotes(id, notes) {
      if (useServer) {
        try {
          const p = await callServer(`/patients/${id}/notes`, { method: 'PATCH', body: { notes } })
          setPatients((x) => x.map((y) => (y.id === id ? { ...y, notes: p.notes } : y)))
          return {}
        } catch (e) { return { error: e.message } }
      }
      setPatients((x) => x.map((y) => (y.id === id ? { ...y, notes } : y)))
      return {}
    },
    // المريض بيزيد أجوبته الصحية بآخر ملاحظاته
    async addHealthNotes(id, add) {
      if (useServer) {
        try { await callServer(`/patients/${id}/notes`, { method: 'PATCH', body: { add } }); return {} } catch (e) { return { error: e.message } }
      }
      setPatients((x) => x.map((y) => (y.id === id ? { ...y, notes: [y.notes, add].filter(Boolean).join('\n') } : y)))
      return {}
    },
    // زيادة علاج: بيرجّع فاضي إذا زبط، أو رسالة الخطأ
    async addTreatment(t) {
      if (useServer) {
        try {
          const saved = await callServer('/treatments', { method: 'POST', body: t })
          setTreatments((x) => [saved, ...x])
          setAppointments(await callServer('/appointments')) // يمكن السيرفر عمل موعد جديد (Walk-in)
          return {}
        } catch (e) { return { error: e.message } }
      }
      setTreatments((x) => [{ id: nextId(x), date: TODAY, time: nowTime(), paid: false, ...t }, ...x])
      return {}
    },
    // المريض دفع: بيرجّع فاضي إذا زبط، أو رسالة الخطأ
    async markPaid(id) {
      if (useServer) {
        try {
          const saved = await callServer(`/treatments/${id}/paid`, { method: 'PATCH' })
          setTreatments((x) => x.map((t) => (t.id === id ? saved : t)))
          return {}
        } catch (e) { return { error: e.message } }
      }
      setTreatments((x) => x.map((t) => (t.id === id ? { ...t, paid: true } : t)))
      return {}
    },
    // زيادة أو تعديل سؤال: بيرجّعوا فاضي إذا زبط، أو رسالة الخطأ
    async saveFaq(f) {
      if (useServer) {
        try {
          const body = { question: f.question, answer: f.answer, link: f.link, visible: f.visible }
          const q = f.id ? await callServer(`/chatbot/${f.id}`, { method: 'PUT', body }) : await callServer('/chatbot', { method: 'POST', body })
          if (f.id) setFaqs((x) => x.map((y) => (y.id === q.id ? { ...y, ...q } : y)))
          else setFaqs((x) => [...x.map((y) => ({ ...y, isNew: false })), { ...q, isNew: true }])
          return {}
        } catch (e) { return { error: e.message } }
      }
      if (f.id) setFaqs((x) => x.map((q) => (q.id === f.id ? { ...q, ...f } : q)))
      else setFaqs((x) => [...x.map((q) => ({ ...q, isNew: false })), { ...f, id: nextId(x), isNew: true }])
      return {}
    },
    async deleteFaq(id) {
      if (useServer) {
        try { await callServer(`/chatbot/${id}`, { method: 'DELETE' }) } catch (e) { return { error: e.message } }
      }
      setFaqs((x) => x.filter((q) => q.id !== id))
      return {}
    },
    setWorkingHours,
    // Doctor: save the 7 days (in MySQL when the server is used)
    async saveWorkingHours(rows) {
      if (useServer) {
        try { await callServer('/hours', { method: 'PUT', body: rows }) } catch (e) { return { error: e.message } }
      }
      setWorkingHours(rows)
      return {}
    },
    // Doctor only: wipe every test account, patient and record saved in this browser
    resetAll() {
      try { localStorage.removeItem(KEY); localStorage.removeItem(SKEY); sessionStorage.removeItem(SKEY) } catch { /* storage blocked */ }
      window.location.hash = '#/'
      window.location.reload()
    },

    // Reviews: a patient rates a finished visit. New reviews stay hidden until the doctor shows them.
    // التلات دوال بيرجّعوا فاضي إذا زبط، أو رسالة الخطأ
    async addReview({ appointmentId, rating, comment }) {
      if (useServer) {
        try {
          const r = await callServer('/reviews', { method: 'POST', body: { appointmentId, rating, comment } })
          setReviews((x) => [r, ...x.filter((y) => y.id !== r.id)])
          return {}
        } catch (e) { return { error: e.message } }
      }
      const a = appointments.find((x) => x.id === appointmentId)
      if (!a || reviews.some((r) => r.appointmentId === appointmentId)) return {}
      setReviews((x) => [{ id: nextId(x), patientId: a.patientId, appointmentId, rating, comment: comment.trim(), visible: false, date: TODAY }, ...x])
      return {}
    },
    async setReviewVisible(id, visible) {
      setReviews((x) => x.map((r) => (r.id === id ? { ...r, visible } : r))) // منغيّرها عالشاشة دغري
      if (!useServer) return {}
      try {
        await callServer(`/reviews/${id}`, { method: 'PATCH', body: { visible } })
        loadPublicReviews() // لائحة الصفحة الرئيسية كمان بتتغيّر
        return {}
      } catch (e) {
        setReviews((x) => x.map((r) => (r.id === id ? { ...r, visible: !visible } : r))) // ما انحفظ، فمنرجّعها متل ما كانت
        return { error: e.message }
      }
    },
    async deleteReview(id) {
      if (useServer) {
        try { await callServer(`/reviews/${id}`, { method: 'DELETE' }) } catch (e) { return { error: e.message } }
        loadPublicReviews()
      }
      setReviews((x) => x.filter((r) => r.id !== id))
      return {}
    },
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}
