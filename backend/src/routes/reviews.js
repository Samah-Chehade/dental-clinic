// routes/reviews.js: تقييمات المرضى (جدول التقييمات)
//   GET    /api/reviews/public  -> التقييمات الظاهرة بالصفحة الرئيسية، لأي حدا
//   GET    /api/reviews         -> الدكتورة بتشوف الكل، والمريض بيشوف تقييماته بس
//   POST   /api/reviews         -> المريض بيقيّم زيارة خلصت
//   PATCH  /api/reviews/:id     -> الدكتورة بتظهّر أو بتخبّي التقييم
//   DELETE /api/reviews/:id     -> الدكتورة بتمحي التقييم
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// صف من الداتابيز بشكل الموقع
function toWeb(r) {
  return {
    id: r.review_id,
    appointmentId: r.appointment_id,
    patientId: r.patient_id,
    rating: r.rating,
    comment: r.comment || '',
    visible: !!r.is_visible, // 0 أو 1 بيصيروا غلط أو صح
    date: String(r.created_at).slice(0, 10), // التاريخ بس بدون الساعة
  }
}

// الاسم الأول وأول حرف من الاسم التاني، متل سارة ح. لحتى ما يبيّن الاسم كامل بالصفحة العامة
function shortName(full) {
  const [first = '', second = ''] = String(full || '').trim().split(/\s+/)
  return second ? `${first} ${second[0]}.` : first
}

// رقم ملف المريض اللي عامل تسجيل دخول
async function patientIdOf(userId) {
  const [p] = await query('SELECT patient_id FROM patients WHERE user_id = ?', [userId])
  return p ? p.patient_id : null
}


// GET /api/reviews/public   بدون تسجيل دخول
// بس التقييمات اللي الدكتورة ظهّرتها، مع اسم قصير

router.get('/public', async (req, res, next) => {
  try {
    const rows = await query(
      `SELECT r.*, p.full_name FROM reviews r JOIN patients p ON p.patient_id = r.patient_id
       WHERE r.is_visible = TRUE ORDER BY r.created_at DESC`)
    res.json(rows.map((r) => ({ ...toWeb(r), patientId: null, appointmentId: null, name: shortName(r.full_name) })))
  } catch (e) { next(e) }
})

// GET /api/reviews   الدكتورة أو المريض

router.get('/', requireLogin('doctor', 'patient'), async (req, res, next) => {
  try {
    let rows
    if (req.user.role === 'patient') {
      // المريض بيشوف تقييماته بس، لحتى يعرف أي زيارة قيّمها
      rows = await query(
        `SELECT r.* FROM reviews r JOIN patients p ON p.patient_id = r.patient_id
         WHERE p.user_id = ? ORDER BY r.created_at DESC`, [req.user.id])
    } else {
      rows = await query('SELECT * FROM reviews ORDER BY created_at DESC')
    }
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})


// POST /api/reviews   { appointmentId, rating, comment }   المريض بس

router.post('/', requireLogin('patient'), async (req, res, next) => {
  try {
    const appointmentId = Number(req.body.appointmentId) || 0
    const rating = Number(req.body.rating)
    const comment = String(req.body.comment || '').trim()

    // 1. التقييم رقم صحيح من 1 لـ 5
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Please choose from 1 to 5 stars' })
    // 2. التعليق اختياري، بس مش أكتر من 300 حرف
    if (comment.length > 300) return res.status(400).json({ error: 'The comment is too long (300 characters at most)' })

    // 3. الموعد موجود
    const [a] = await query('SELECT * FROM appointments WHERE appointment_id = ?', [appointmentId])
    if (!a) return res.status(404).json({ error: 'Appointment not found' })
    // 4. الموعد للمريض نفسه، ورقمه جايي من التوكن مش من الصفحة
    if (a.patient_id !== await patientIdOf(req.user.id)) return res.status(403).json({ error: 'You are not allowed to do this' })
    // 5. الزيارة لازم تكون خلصت
    if (a.status !== 'done') return res.status(400).json({ error: 'You can rate a visit after it is done' })
    // 6. تقييم واحد بس لكل زيارة
    const [old] = await query('SELECT review_id FROM reviews WHERE appointment_id = ?', [appointmentId])
    if (old) return res.status(409).json({ error: 'You already rated this visit' })

    // التقييم الجديد بيضل مخبّى لحتى الدكتورة تقراه وتظهّره
    const r = await query(
      'INSERT INTO reviews (appointment_id, patient_id, rating, comment, is_visible) VALUES (?, ?, ?, ?, FALSE)',
      [appointmentId, a.patient_id, rating, comment || null])
    const [saved] = await query('SELECT * FROM reviews WHERE review_id = ?', [r.insertId])
    res.status(201).json(toWeb(saved))
  } catch (e) { next(e) }
})


// PATCH /api/reviews/:id   { visible }   الدكتورة بس

router.patch('/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const r = await query('UPDATE reviews SET is_visible = ? WHERE review_id = ?', [!!req.body.visible, id])
    // ما في ولا صف تغيّر يعني التقييم مش موجود
    if (!r.affectedRows) return res.status(404).json({ error: 'Review not found' })
    const [saved] = await query('SELECT * FROM reviews WHERE review_id = ?', [id])
    res.json(toWeb(saved))
  } catch (e) { next(e) }
})


// DELETE /api/reviews/:id   الدكتورة بس

router.delete('/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    const r = await query('DELETE FROM reviews WHERE review_id = ?', [Number(req.params.id)])
    if (!r.affectedRows) return res.status(404).json({ error: 'Review not found' })
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default router
