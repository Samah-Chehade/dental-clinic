import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { initials, longDate, iso, addDays } from '../utils'

export const ToothIcon = ({ size = 22, color = 'currentColor', stroke = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 3c-2.5 0-4 2-4 4.5 0 2 .6 3.4 1.2 4.8.6 1.5.8 3.2 1.1 5 .3 2 .8 3.7 1.9 3.7 1.4 0 1.6-2.4 2.1-4.5.3-1.3.9-2.2 2.7-2.2s2.4.9 2.7 2.2c.5 2.1.7 4.5 2.1 4.5 1.1 0 1.6-1.7 1.9-3.7.3-1.8.5-3.5 1.1-5 .6-1.4 1.2-2.8 1.2-4.8C21 5 19.5 3 17 3c-2 0-3 1-5 1S9 3 7 3z" />
  </svg>
)

export function Modal({ title, onClose, children, footer, wide }) {
  return (
    <div className="mdl-back" onClick={onClose}>
      <div className={`modal-content ${wide ? 'wide' : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header px-3 py-2 d-flex justify-content-between">
          <h5 className="modal-title fw-bold fs-6">{title}</h5>
          <button className="btn btn-sm border-0" onClick={onClose} aria-label="Close"><X size={18} /></button>
        </div>
        <div className="modal-body p-3">{children}</div>
        {footer && <div className="modal-footer px-3 py-2">{footer}</div>}
      </div>
    </div>
  )
}

const THEME_BG = { blue: '#E8590C', green: '#198754', purple: '#6F42C1', teal: '#20C997', red: '#DC3545' }
export function Avatar({ user, size = 'sm', color }) {
  const bg = color || (user.role === 'doctor' ? '#6F42C1' : user.role === 'secretary' ? '#FD7E14' : undefined)
  const cls = size === 'lg' ? 'avatar-lg' : 'avatar-sm'
  const style = size === 'lg' ? { background: bg } : user.role !== 'patient' ? { background: bg, color: '#fff' } : {}
  return (
    <span className={cls} style={style}>
      {user.photo ? <img src={user.photo} alt="" /> : user.role === 'patient' ? user.name[0] : initials(user.name)}
    </span>
  )
}
export { THEME_BG }

export function SmallBox({ value, label, color, icon: Icon, onClick, note }) {
  return (
    <div className={`small-box sb-${color}`}>
      <div className="inner">
        <div style={{ minWidth: 0 }}>
          <p>{label}</p>
          <h3><CountUp value={value} /></h3>
          {note && <div className="sb-note">{note}</div>}
        </div>
        {Icon && <span className="sb-ic"><Icon size={22} strokeWidth={2} /></span>}
      </div>
      {onClick && <button type="button" onClick={onClick} className="more w-100 border-0">More info →</button>}
    </div>
  )
}

export function StatusBadge({ status, patientView }) {
  const map = {
    booked: ['Booked', 'primary'],
    inclinic: ['In clinic', 'warning text-dark'],
    done: ['Done', 'success'],
    cancelled: ['Cancelled', patientView ? 'secondary' : 'danger'],
  }
  const [label, cls] = map[status] || [status, 'secondary']
  return <span className={`badge rounded-pill bg-${cls}`}>{label}</span>
}

// Animates a number (or "$1,250") from 0 up to its value
export function CountUp({ value, ms = 900 }) {
  const str = String(value)
  const m = str.match(/^(\D*)([\d,]+)(.*)$/)
  const target = m ? Number(m[2].replace(/,/g, '')) : null
  const [n, setN] = useState(target)
  useEffect(() => {
    if (target === null) return
    let reduce = false
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { /* ignore */ }
    if (reduce || target === 0) { setN(target); return }
    let raf, t0
    const step = (t) => {
      if (!t0) t0 = t
      const k = Math.min(1, (t - t0) / ms)
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    setN(0); raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  if (target === null) return str
  return `${m[1]}${(n ?? target).toLocaleString('en-US')}${m[3]}`
}

// Five stars. Pass onChange to make it clickable.
export function Stars({ value = 0, size = 16, onChange, className = '' }) {
  const [hover, setHover] = useState(0)
  const shown = hover || value
  return (
    <span className={`stars ${onChange ? 'pick' : ''} ${className}`} role={onChange ? 'radiogroup' : 'img'} aria-label={`${value} out of 5 stars`}
      onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, shown - n + 1))
        const star = (
          <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
            <defs><linearGradient id={`sg${n}-${Math.round(fill * 100)}`}><stop offset={fill} stopColor="#F5B301" /><stop offset={fill} stopColor="#D9DEE5" /></linearGradient></defs>
            <path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.3l-5.8 3.1 1.2-6.5L2.6 9.4l6.5-.8Z" fill={`url(#sg${n}-${Math.round(fill * 100)})`} />
          </svg>
        )
        return onChange
          ? <button key={n} type="button" className="star-btn" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}>{star}</button>
          : <span key={n}>{star}</span>
      })}
    </span>
  )
}

// صورة المريض إذا حطّها بصفحة حسابي، وإلا أول حرفين من اسمه
export function Face({ p, className = 'ap-av', style }) {
  const name = (p && p.name) || '?'
  return <span className={className} style={style}>{p && p.photo ? <img src={p.photo} alt="" /> : name.replace('Dr. ', '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
}

// لائحة طويلة متل جهات الاتصال: بتنزل جوّا الصندوق، بتحمّل 20 كل مرّة لمّا توصل لتحت،
// وشريط من A لـ Z عاليمين للتنقّل السريع
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const letterOf = (p) => { const c = (p.name || '').trim().charAt(0).toUpperCase(); return LETTERS.includes(c) ? c : '#' }
export function AzList({ items, render, empty, step = 20, resetKey = '' }) {
  const box = useRef(null)
  const end = useRef(null)
  const [n, setN] = useState(step)
  const [cur, setCur] = useState('')
  // بحث جديد: منرجع لأوّل اللائحة
  useEffect(() => { setN(step); if (box.current) box.current.scrollTop = 0 }, [resetKey]) // eslint-disable-line react-hooks/exhaustive-deps
  // لمّا آخر اللائحة يبيّن، منزيد 20
  useEffect(() => {
    const el = end.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setN((x) => Math.min(x + step, items.length)) }, { root: box.current, rootMargin: '160px' })
    io.observe(el)
    return () => io.disconnect()
  }, [items.length, n, step])
  const shown = items.slice(0, n)
  const has = new Set(items.map(letterOf))
  // الحرف الظاهر فوق وإنتِ نازلة
  const onScroll = () => {
    const heads = box.current.querySelectorAll('[data-letter]')
    let c = ''
    heads.forEach((h) => { if (h.offsetTop <= box.current.scrollTop + 4) c = h.dataset.letter })
    setCur(c)
  }
  const jump = (L) => {
    const idx = items.findIndex((p) => letterOf(p) === L)
    if (idx < 0) return
    if (idx >= n) setN(idx + step)
    setTimeout(() => {
      const h = box.current?.querySelector(`[data-letter="${L}"]`)
      if (h) box.current.scrollTo({ top: h.offsetTop, behavior: 'smooth' })
    }, 30)
  }
  if (!items.length) return <div className="text-center text-muted py-5">{empty}</div>
  // منقسم اللي ظاهر لمجموعات حسب أول حرف
  const groups = []
  shown.forEach((p, i) => {
    const L = letterOf(p)
    if (!groups.length || groups.at(-1).L !== L) groups.push({ L, rows: [] })
    groups.at(-1).rows.push([p, i])
  })
  return (
    <div className="az-wrap">
      <div className="az-box" ref={box} onScroll={onScroll}>
        {groups.map((g) => (
          <section key={g.L} className="az-group" data-letter={g.L}>
            {g.rows.map(([p, i]) => <div key={p.id} className="d-contents">{render(p, i % step)}</div>)}
          </section>
        ))}
        {n < items.length && (
          <div ref={end} aria-hidden="true">
            {[0, 1, 2].map((k) => <div key={k} className="az-skel"><span className="sk-av" /><span className="sk-lines"><span /><span /></span></div>)}
          </div>
        )}
      </div>
      <nav className="az-rail" aria-label="Jump to letter">
        {LETTERS.map((L) => (
          <button key={L} type="button" disabled={!has.has(L)} className={cur === L ? 'on' : ''} onClick={() => jump(L)}>{L}</button>
        ))}
      </nav>
    </div>
  )
}

// تحميل تلقائي: بيبيّن 20، ولمّا آخر اللائحة يبيّن جوّا الصندوق بيزيد 20
export function useMore(total, step = 20, resetKey = '') {
  const box = useRef(null)
  const end = useRef(null)
  const [n, setN] = useState(step)
  useEffect(() => { setN(step); if (box.current) box.current.scrollTop = 0 }, [resetKey]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = end.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setN((x) => Math.min(x + step, total)) }, { root: box.current, rootMargin: '160px' })
    io.observe(el)
    return () => io.disconnect()
  }, [total, n, step])
  return { box, end, n, more: n < total }
}

// عنوان التاريخ: اليوم، بكرا، مبارح، وإلا التاريخ كامل
export function dateTitle(d) {
  const today = iso(new Date())
  if (d === today) return 'Today'
  if (d === addDays(today, 1)) return 'Tomorrow'
  if (d === addDays(today, -1)) return 'Yesterday'
  return longDate(d)
}

// سطور رمادية بتلمع وهيّ عم تحمّل
export const Skeleton = () => [0, 1, 2].map((k) => <div key={k} className="az-skel"><span className="sk-av" /><span className="sk-lines"><span /><span /></span></div>)

// لائحة مرتّبة بالتاريخ: صندوق ثابت، تحميل تلقائي، والتاريخ ثابت فوق كل مجموعة
export function DateList({ items, dateOf, render, empty, step = 20, resetKey = '' }) {
  const m = useMore(items.length, step, resetKey)
  if (!items.length) return <div className="text-center text-muted py-5">{empty}</div>
  const groups = []
  items.slice(0, m.n).forEach((x, i) => {
    const d = dateOf(x)
    if (!groups.length || groups.at(-1).d !== d) groups.push({ d, rows: [] })
    groups.at(-1).rows.push([x, i])
  })
  return (
    <div className="dl-box" ref={m.box}>
      {groups.map((g) => (
        <section key={g.d} className="dl-group">
          <div className={`dl-head ${dateTitle(g.d) === 'Today' ? 'today' : ''}`}><span>{dateTitle(g.d)}</span><small>{g.rows.length}{m.more && g === groups.at(-1) ? '+' : ''}</small></div>
          {g.rows.map(([x, i]) => <div key={x.id} className="d-contents">{render(x, i % step)}</div>)}
        </section>
      ))}
      {m.more && <div ref={m.end} aria-hidden="true"><Skeleton /></div>}
    </div>
  )
}
