// العلاجات والدفع (جدول procedures)
//   GET   /api/treatments           -> الدكتورة والسكرتيرة بيشوفوا الكل، والمريض بيشوف علاجاته بس
//   POST  /api/treatments           -> الدكتورة بتزيد علاج بملف المريض
//   PATCH /api/treatments/:id/paid  -> السكرتيرة (أو الدكتورة) بتعمل إنه المريض دفع
// Income Report ما إلو ملف لحالو: بيجمع العلاجات يلّي انْدفعت من هون
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// حالات السنّ المسموحة بالجدول
const CONDITIONS = ['healthy', 'decay', 'filled', 'extracted', 'rootcanal', 'crown', 'implant', 'veneer', 'bridge']

// تاريخ اليوم والوقت هلّق: "2026-12-21" و "13:05"
function nowParts() {
  const d = new Date()
  const two = (n) => String(n).padStart(2, '0')
  return { today: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, now: `${two(d.getHours())}:${two(d.getMinutes())}` }
}

// منجيب العلاج مع موعده، لأنه التاريخ والمريض محفوظين بالموعد
const SELECT = `SELECT pr.*, a.patient_id, a.appt_date
                  FROM procedures pr
                  JOIN appointments a ON a.appointment_id = pr.appointment_id`

// toWeb: سطر من MySQL -> الشكل يلّي بيستعمله الموقع
function toWeb(r) {
  const price = Number(r.price)
  return {
    id: r.procedure_id,
    patientId: r.patient_id,
    date: r.appt_date, // "2026-12-21"
    time: String(r.created_at).slice(11, 16), // "2026-12-21 13:05:00" -> "13:05"
    tooth: r.tooth_number, // رقم السنّ، أو null إذا العلاج للتمّ كلّه
    procedure: r.procedure_name,
    // الموقع بيكتب "checked" للسنّ يلّي انفحص وطلع منيح، والجدول بيكتب "healthy"
    // والعلاج يلّي للتمّ كلّه (بلا سنّ) ما إلو حالة سنّ
    condition: r.tooth_number ? (r.tooth_condition === 'healthy' ? 'checked' : r.tooth_condition) : null,
    notes: r.notes || '',
    price,
    paid: !!r.is_paid,
    noCharge: price === 0, // فحص بلا مصاري (Decay found / Healthy)
  }
}


// GET /api/treatments

router.get('/', requireLogin(), async (req, res, next) => {
  try {
    let rows
    if (req.user.role === 'patient') {
      // المريض: بس علاجاته هو
      rows = await query(`${SELECT} JOIN patients p ON p.patient_id = a.patient_id
                          WHERE p.user_id = ? ORDER BY a.appt_date DESC, pr.procedure_id DESC`, [req.user.id])
    } else {
      rows = await query(`${SELECT} ORDER BY a.appt_date DESC, pr.procedure_id DESC`)
    }
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})


// POST /api/treatments   (الدكتورة بس)
// body: { patientId, tooth, procedure, condition, notes, price }

router.post('/', requireLogin('doctor'), async (req, res, next) => {
  try {
    const { patientId, procedure, notes } = req.body
    const tooth = req.body.tooth ? Number(req.body.tooth) : null
    const price = Number(req.body.price)
    // "checked" بالموقع = "healthy" بالجدول، وإذا ما في حالة منكتب healthy
    const condition = req.body.condition === 'checked' || !req.body.condition ? 'healthy' : req.body.condition

    // الفحوصات قبل ما نكتب بالداتابيز
// إذا ما في اسم للعلاج، أو الاسم أطول من 50 حرف، بيرجّع 400
    if (!procedure || String(procedure).length > 50) return res.status(400).json({ error: 'Please choose the treatment' })
    if (!Number.isFinite(price) || price < 0) return res.status(400).json({ error: 'Please write the price' })

    if (tooth !== null && !(tooth >= 11 && tooth <= 48)) return res.status(400).json({ error: 'The tooth number is not right' })
    if (!CONDITIONS.includes(condition)) return res.status(400).json({ error: 'The tooth condition is not right' })
      
    const [patient] = await query('SELECT patient_id FROM patients WHERE patient_id = ?', [patientId])
    if (!patient) return res.status(404).json({ error: 'Patient not found' })

    // كل علاج لازم يكون مربوط بموعد. منفتّش على موعد المريض اليوم:
    // الأول يلّي هو بالعيادة (in_clinic)، وبعدين المحجوز، وبعدين يلّي خلص
    const { today, now } = nowParts()
    let [appt] = await query(
      `SELECT appointment_id FROM appointments
        WHERE patient_id = ? AND appt_date = ? AND status <> 'cancelled'
        ORDER BY FIELD(status, 'in_clinic', 'booked', 'done'), appt_time LIMIT 1`, [patientId, today])

    // ما عنده موعد اليوم (إجا بلا موعد): منعملّه موعد اليوم هلّق، وهو بالعيادة
    if (!appt) {
      const r = await query(
        "INSERT INTO appointments (patient_id, booked_by, appt_date, appt_time, reason, status) VALUES (?, ?, ?, ?, 'Walk-in', 'in_clinic')",
        [patientId, req.user.id, today, now])
      appt = { appointment_id: r.insertId }
    }

    // الفحص بلا مصاري بينكتب إنه مدفوع، لحتى ما يطلع بصفحة Payments
    const r = await query(
      `INSERT INTO procedures (appointment_id, tooth_number, procedure_name, tooth_condition, notes, price, is_paid)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [appt.appointment_id, tooth, String(procedure), condition, notes ? String(notes).slice(0, 1000) : null, price, price === 0 ? 1 : 0])

    const [row] = await query(`${SELECT} WHERE pr.procedure_id = ?`, [r.insertId])
    res.status(201).json(toWeb(row)) // 201 = انعمل
  } catch (e) { next(e) }
})


// PATCH /api/treatments/:id/paid   (السكرتيرة أو الدكتورة)
// منحفظ إنه انْدفع، ووقت الدفع، ومين قبض

router.patch('/:id/paid', requireLogin('secretary', 'doctor'), async (req, res, next) => {
  try {
    const r = await query(
      'UPDATE procedures SET is_paid = 1, paid_at = NOW(), received_by = ? WHERE procedure_id = ? AND is_paid = 0',
      [req.user.id, req.params.id])
    // ما تغيّر ولا سطر: يا العلاج مش موجود، يا انْدفع من قبل
    if (r.affectedRows === 0) return res.status(404).json({ error: 'Treatment not found or already paid' })
    const [row] = await query(`${SELECT} WHERE pr.procedure_id = ?`, [req.params.id])
    res.json(toWeb(row))
  } catch (e) { next(e) }
})

export default router
