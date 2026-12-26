// تذكير المواعيد: كل يوم الساعة ٦ المسا، السيرفر لحاله بيبعت إيميل لكل مريض عنده موعد بكرا
// وكل تذكير بينسجّل بجدول reminders: انبعت (sent) أو فشل (failed)
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'
import { sendReminder } from '../mailer.js'

const router = Router()

//     send_hour 4h 
const SEND_HOUR =16

// بيبعت تذكيرات لمواعيد بكرا، وبيرجّع قدّيش موعد لقى
export async function sendTomorrowReminders() {
  // مواعيد بكرا يلّي بعدها محجوزة (booked)، وعند المريض إيميل،
  // وما انبعتلها تذكير قبل (لحتى ما يوصل المريض إيميلين)
  const rows = await query(
    `SELECT a.appointment_id, a.appt_date, a.appt_time, a.reason, p.full_name, p.email
       FROM appointments a
       JOIN patients p ON p.patient_id = a.patient_id
      WHERE a.appt_date = CURDATE() + INTERVAL 1 DAY
        AND a.status = 'booked'
        AND p.email IS NOT NULL AND p.email <> ''
        AND NOT EXISTS (SELECT 1 FROM reminders r WHERE r.appointment_id = a.appointment_id AND r.status = 'sent')
      ORDER BY a.appt_time`
  )

  // لكل موعد: منبعت الإيميل، ومنسجّل النتيجة بجدول reminders
  // sent_by = NULL لأنه السيرفر بعته لحاله، مش حدا من الموظفين
  for (const a of rows) {
    const status = await sendReminder({ to: a.email, name: a.full_name, date: a.appt_date, time: a.appt_time, reason: a.reason })
    await query(
      'INSERT INTO reminders (appointment_id, sent_by, channel, status) VALUES (?, NULL, ?, ?)',
      [a.appointment_id, 'email', status]
    )
  }
  return rows.length
}

// منشغّلها مرّة لمّا يقوم السيرفر: كل دقيقة منشيّك إذا صارت الساعة ٦
// lastDay بيتذكّر آخر يوم بعتنا فيه، لحتى ما نبعت كل دقيقة
let lastDay = null
export function startReminders() {
  const check = async () => {
    const now = new Date()
    const today = now.toLocaleDateString('en-CA') // مثلاً "2026-12-21"
    //إذا الساعة بعد ما صارت 4، أو بعتت اليوم من قبل، وقّف وما تعمل شي
    if (now.getHours() < SEND_HOUR || lastDay === today) return
    lastDay = today
    try {
      const n = await sendTomorrowReminders()
      console.log(`  Reminders: checked tomorrow's appointments (${n} to send)`)
    } catch (e) {
      console.error('  Reminders failed:', e.message)
    }
  }

  check()
  setInterval(check, 60 * 1000)
  console.log(`Reminders will be sent every day at ${SEND_HOUR}:00`)
}

// GET /api/reminders -> حالة تذكيرات مواعيد بكرا، لصفحة Reminders (الدكتورة والسكرتيرة)
router.get('/', requireLogin('doctor', 'secretary'), async (req, res) => {
  const rows = await query(
    `SELECT r.appointment_id, r.status, r.sent_at
       FROM reminders r
       JOIN appointments a ON a.appointment_id = r.appointment_id
      WHERE a.appt_date = CURDATE() + INTERVAL 1 DAY
      ORDER BY r.reminder_id`
  )
  // إذا موعد إلو أكتر من سطر (فشل، وبعدين انبعت)، "sent" بيربح
  const byAppt = {}
  for (const r of rows) {
    if (byAppt[r.appointment_id]?.status === 'sent') continue
    byAppt[r.appointment_id] = { appointmentId: r.appointment_id, status: r.status, sentAt: r.sent_at }
  }
  res.json(Object.values(byAppt))
})

export default router
