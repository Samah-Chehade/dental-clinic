
// ملف المواعيد: عرض المواعيد، الأوقات المحجوزة، حجز موعد جديد، وتعديل موعد (إلغاء، نقل، أو تغيير حالته)
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// الموقع بيكتب الحالة بالعيادة بلا شحطة، والداتابيز بيكتبها مع شحطة تحتية
const toDb = (s) => (s === 'inclinic' ? 'in_clinic' : s)
const fromDb = (s) => (s === 'in_clinic' ? 'inclinic' : s)
// الحالات المسموحة: محجوز، بالعيادة، خلص، ملغي
const STATUSES = ['booked', 'inclinic', 'done', 'cancelled']

// بتحوّل سطر من الداتابيز للشكل اللي بيستعمله الموقع
function toWeb(a) {
  return {
    id: a.appointment_id,
    patientId: a.patient_id,
    date: a.appt_date, // متل 2026-12-17
    time: String(a.appt_time).slice(0, 5), // من 10:30:00 لـ 10:30
    reason: a.reason,
    status: fromDb(a.status),
  }
}

// تاريخ اليوم والساعة هلّق من الكمبيوتر، متل 2026-12-14 و 13:05
function nowParts() {
  const d = new Date()
  //إذا الرقم من خانة وحدة، حطّ صفر قدّامه ==> 5 : 05
  const two = (n) => String(n).padStart(2, '0')
  return { today: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, now: `${two(d.getHours())}:${two(d.getMinutes())}` }
}
// بتحوّل الساعة لدقايق: 10:30 بتصير 630
const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5))

// رقم ملف المريض اللي عامل تسجيل دخول، من جدول المرضى
async function patientIdOf(userId) {

  const [p] = await query('SELECT patient_id FROM patients WHERE user_id = ?', [userId])
  return p ? p.patient_id : null
}


// الأسئلة الأربعة قبل ما نكتب أي موعد
// بترجّع فاضي إذا الوقت منيح، أو رقم الخطأ مع الرسالة إذا في مشكلة
// رقم الموعد المستثنى: وقت نقل موعد، وقته القديم ما بينحسب محجوز

async function checkTime(date, time, exceptId = 0) {
  // التاريخ لازم يكون 4 أرقام شحطة رقمين شحطة رقمين، والوقت رقمين نقطتين رقمين
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) return [400, 'Please choose a date and a time']

  // ١. هالوقت مَرَق؟
  const { today, now } = nowParts()
  if (date < today || (date === today && time <= now)) return [400, 'This time has already passed']

  // ٢. العيادة فاتحة هالنهار؟ بيشوف اليوم بجدول ساعات العمل، وإذا مسكّر بيرفض
  // الكمبيوتر بيعدّ الأحد صفر، والجدول عنّا الإثنين ١ والأحد ٧
  const js = new Date(`${date}T00:00:00`).getDay()
  const [day] = await query('SELECT is_open, open_time, close_time FROM working_hours WHERE day_of_week = ?', [js === 0 ? 7 : js])
  if (!day || !day.is_open) return [400, 'The clinic is closed on this day']

  // ٣. جوّا الدوام وعالساعة أو عالنص؟
  // الساعة بتتحوّل لدقايق إذا الموعد قبل الفتح، أو بيخلص بعد التسكير (الموعد نص ساعة)، أو مش عالساعة أو عالنص، بيرفض
  const m = toMin(time)
  if (m < toMin(day.open_time) || m + 30 > toMin(day.close_time) || m % 30 !== 0) return [400, 'This time is outside the working hours']

  // ٤. الوقت محجوز؟ إذا في موعد تاني بنفس التاريخ والوقت، بيرفض
  // الموعد الملغي ما بيحجز الوقت
  const taken = await query(
    "SELECT appointment_id FROM appointments WHERE appt_date = ? AND appt_time = ? AND status <> 'cancelled' AND appointment_id <> ?",
    [date, time, exceptId])
  if (taken.length) return [409, 'This time is already booked. Please choose another time.']

  // كلّه منيح
  return null
}



// قراءة المواعيد: لأي حدا عامل تسجيل دخول

router.get('/', requireLogin(), async (req, res, next) => {
  try {
    let rows
    if (req.user.role === 'patient') {
      // المريض بيشوف مواعيده هو بس
      rows = await query(
        `SELECT a.* FROM appointments a JOIN patients p ON p.patient_id = a.patient_id
         WHERE p.user_id = ? ORDER BY a.appt_date, a.appt_time`, [req.user.id])
    } else {
      // الدكتورة والسكرتيرة بيشوفوا كل المواعيد
      rows = await query('SELECT * FROM appointments ORDER BY appt_date, appt_time')
    }
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})



// الأوقات المحجوزة بيوم معيّن: لأي حدا عامل تسجيل دخول
// بترجّع الرقم والوقت بس، أبدًا اسم المريض (خصوصية)
// صفحة الحجز بتستعملها لتعرف أيّا أوقات مش فاضية

router.get('/taken', requireLogin(), async (req, res, next) => {
  try {
    const rows = await query(
      "SELECT appointment_id, appt_time FROM appointments WHERE appt_date = ? AND status <> 'cancelled'", [req.query.date || ''])
    res.json(rows.map((r) => ({ id: r.appointment_id, time: String(r.appt_time).slice(0, 5) })))
  } catch (e) { next(e) }
})



// حجز موعد جديد: بيبعت رقم المريض والتاريخ والوقت والسبب

router.post('/', requireLogin(), async (req, res, next) => {
  try {
    const { date, time, reason = 'Check-up' } = req.body
    let patientId
    if (req.user.role === 'patient') {
      // المريض دايمًا بيحجز لحاله: رقم ملفّه منجيبه من بطاقة الدخول، مش من الصفحة
      patientId = await patientIdOf(req.user.id)
    } else {
      // الدكتورة أو السكرتيرة بيحجزوا للمريض اللي اختاروه
      const [p] = await query('SELECT patient_id FROM patients WHERE patient_id = ?', [Number(req.body.patientId) || 0])
      // إذا لقى المريض بالجدول، بياخد رقم ملفّه، وإلّا بيصير فاضي
      patientId = p ? p.patient_id : null
    }
    if (!patientId) return res.status(404).json({ error: 'Patient not found' })

    // الأسئلة الأربعة: مش بالماضي، العيادة فاتحة، جوّا الدوام، والوقت مش محجوز
    const problem = await checkTime(date, time)
  // إذا في مشكلة، بيرجع رمز الخطأ والرسالة
    if (problem) return res.status(problem[0]).json({ error: problem[1] })

    // منكتب الموعد بجدول المواعيد، ومنحفظ مين كبس زر الحجز
    // السبب منقصّه لـ 50 حرف لأنه العمود ما بيساع أكتر
    const r = await query(
      "INSERT INTO appointments (patient_id, booked_by, appt_date, appt_time, reason, status) VALUES (?, ?, ?, ?, ?, 'booked')",
      [patientId, req.user.id, date, time, String(reason).slice(0, 50)])
    const [a] = await query('SELECT * FROM appointments WHERE appointment_id = ?', [r.insertId])
    // ٢٠١ يعني انعمل شي جديد
    res.status(201).json(toWeb(a))
  } catch (e) { next(e) }
})


//patch=> التعديل: بيغيّر جزء من الموعد، يعني حالته (خلص، بالعيادة، ملغي)، أو بينقله لتاريخ وساعة تانيين

router.patch('/:id', requireLogin(), async (req, res, next) => {
  try {
    // رقم الموعد من العنوان
    const id = Number(req.params.id)
    const [a] = await query('SELECT * FROM appointments WHERE appointment_id = ?', [id])
    // الموعد مش موجود
    if (!a) return res.status(404).json({ error: 'Appointment not found' })

    const { status, date, time } = req.body
    if (req.user.role === 'patient') {
      // المريض بيقدر يعدّل موعده هو بس، وإلّا ممنوع
      if (a.patient_id !== await patientIdOf(req.user.id)) return res.status(403).json({ error: 'You are not allowed to do this' })
      // والمريض بيقدر يلغي بس. بالعيادة وخلص بتقرّرهن العيادة
      if (status && status !== 'cancelled') return res.status(403).json({ error: 'You are not allowed to do this' })
    }

    if (date || time) {
      // نقل الموعد: الوقت الجديد لازم ينجح بنفس الأسئلة الأربعة، ووقته القديم ما بينحسب محجوز
      const problem = await checkTime(date, time, id)
      if (problem) return res.status(problem[0]).json({ error: problem[1] })
      await query('UPDATE appointments SET appt_date = ?, appt_time = ? WHERE appointment_id = ?', [date, time, id])
    }

    if (status) {
      // الحالة لازم تكون وحدة من الأربعة
      if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Unknown status' })
      // بالعيادة وخلص بس بنهار الزيارة أو بعده، مش لموعد جايي
      const { today } = nowParts()
      if ((status === 'inclinic' || status === 'done') && a.appt_date > today) return res.status(400).json({ error: 'This visit has not come yet' })
      await query('UPDATE appointments SET status = ? WHERE appointment_id = ?', [toDb(status), id])
    }

    // منرجّع الموعد بعد التعديل
    const [updated] = await query('SELECT * FROM appointments WHERE appointment_id = ?', [id])
    res.json(toWeb(updated))
  } catch (e) { next(e) }
})

export default router