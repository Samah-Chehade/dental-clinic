const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

export const parse = (iso) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) }
export const iso = (dt) => `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
export const addDays = (isoStr, n) => { const d = parse(isoStr); d.setDate(d.getDate() + n); return iso(d) }
export const dayName = (isoStr) => DAYS[parse(isoStr).getDay()]
export const shortDate = (isoStr) => { const d = parse(isoStr); return `${DAYS[d.getDay()].slice(0, 3)} ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` }
export const longDate = (isoStr) => { const d = parse(isoStr); return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` }
export const dayMonth = (isoStr) => { const d = parse(isoStr); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` }
export const monthName = (i) => MONTHS[i]
export const fmtTime = (t) => t.replace(/^0/, '')
export const initials = (name) => name.replace('Dr. ', '').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()

export const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m }
export const toTime = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

// All 30-minute slots of a day, from the doctor's working hours
export function slotsFor(isoStr, workingHours) {
  const name = dayName(isoStr)
  const wh = workingHours.find((w) => w.day === name)
  if (!wh || !wh.open) return []
  const out = []
  for (let m = toMin(wh.from); m + 30 <= toMin(wh.to); m += 30) out.push(toTime(m))
  return out
}

export const STATUS = {
  booked: { label: 'Booked', cls: 'primary' },
  inclinic: { label: 'In clinic', cls: 'warning' },
  done: { label: 'Done', cls: 'success' },
  cancelled: { label: 'Cancelled', cls: 'danger' },
}

// Monday of the week that contains this date
export const mondayOf = (isoStr) => addDays(isoStr, -((parse(isoStr).getDay() + 6) % 7))
