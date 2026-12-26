// Clinic working hours (table working_hours).
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// MySQL gives a time as "09:00:00"; the website uses "09:00"
const hhmm = (t, fallback) => (t ? t.slice(0, 5) : fallback)

// GET /api/hours   (anyone: the home page and the booking page need it)
router.get('/', async (req, res, next) => {
  try {
    const rows = await query('SELECT day_name, is_open, open_time, close_time FROM working_hours ORDER BY day_of_week')
    res.json(rows.map((r) => ({
      day: r.day_name,
      open: !!r.is_open,
      from: hhmm(r.open_time, '09:00'),
      to: hhmm(r.close_time, '13:00'),
    })))
  } catch (e) { next(e) }
})

// PUT /api/hours   [ { day, open, from, to }, ... 7 days ]   (doctor only)
router.put('/', requireLogin('doctor'), async (req, res, next) => {
  try {
    const days = req.body
    if (!Array.isArray(days) || days.length !== 7) return res.status(400).json({ error: 'Please send the 7 days' })
    for (const d of days) {
      if (d.open && (!d.from || !d.to || d.from >= d.to)) return res.status(400).json({ error: `${d.day}: the closing time must be after the opening time` })
    }
    for (const d of days) {
      await query(
        'UPDATE working_hours SET is_open = ?, open_time = ?, close_time = ?, updated_by = ? WHERE day_name = ?',


        // !! بتحوّل القيمة لصح أو غلط: صح إذا اليوم مفتوح، وغلط إذا مسكّر

// إذا اليوم مفتوح، حطّ ساعة الفتح والسكّير، وإلّا حطّ فاضي

// رقم الدكتورة اللي عدّلت، ورقم اليوم اللي منعدّله


        [!!d.open, d.open ? d.from : null, d.open ? d.to : null, req.user.id, d.day])
    }

    
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default router
