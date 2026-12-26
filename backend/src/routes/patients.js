// routes/patients.js: the patient files (table patients)
// The doctor and the secretary need the list to book an appointment for a patient.
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// toWeb: turn one MySQL row into the shape the website uses
function toWeb(p) {
  return {
    id: p.patient_id,
    userId: p.user_id, // null when the secretary added the patient by phone
    name: p.full_name,
    phone: p.phone,
    email: p.email || '',
    gender: p.gender || '',
    notes: p.medical_notes || '',
    // p.created-at '2025-06-15' , slice 0...4 => 2025
        since: Number(String(p.created_at).slice(0, 4)), // the year the file was opened
    photo: p.photo || null, // صورة حساب المريض، وإذا ما في صورة منرجّع فاضي ومنعرض الأحرف
  }
}

// GET /api/patients   (doctor and secretary)  => every patient file
router.get('/', requireLogin('doctor', 'secretary'), async (req, res, next) => {
  try {
    // منجيب كمان صورة المريض من جدول المستخدمين، والمريض اللي انضاف بالتلفون ما إلو حساب فصورته فاضية
    const rows = await query('SELECT p.*, u.photo FROM patients p LEFT JOIN users u ON u.user_id = p.user_id ORDER BY p.full_name')
    //res.json send answers to the client
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})


// POST  = add new patients       //post/api/patients   ( name, phone, email ) (doctor and secretary)
// The secretary adds a patient who called the clinic (no online account).
router.post('/', requireLogin('doctor', 'secretary'), async (req, res, next) => {
  try {
    const { name = '', phone = '', email = '' } = req.body
    // name and phone are required -> 400
    if (!name.trim() || !phone.trim()) return res.status(400).json({ error: 'Name and phone are required' })
    const r = await query(
      'INSERT INTO patients (full_name, phone, email) VALUES (?, ?, ?)',
      [name.trim(), phone.trim(), email.trim().toLowerCase() || null])
    // r.insertId = the number MySQL gave the new patient file
    const [p] = await query('SELECT * FROM patients WHERE patient_id = ?', [r.insertId])
    res.status(201).json(toWeb(p)) // 201 = created
  } catch (e) { next(e) }
})


// PATCH /api/patients/:id/notes   (الدكتورة والمريض)
// الدكتورة: { notes } -> بتحطّ الملاحظات الطبية كلّها مكان القديمة
// المريض:   { add }   -> بيزيد أجوبته الصحية بآخر الملاحظات، وبس على ملفّه هو
// الملاحظات بتنحفظ بخانة medical_notes بجدول patients

router.patch('/:id/notes', requireLogin('doctor', 'patient'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    if (req.user.role === 'patient') {
      // المريض ما فيه يكتب إلّا على ملفّه هو -> 403
      const [me] = await query('SELECT patient_id FROM patients WHERE user_id = ?', [req.user.id])
      if (!me || me.patient_id !== id) return res.status(403).json({ error: 'You are not allowed to do this' })
      const add = String(req.body.add || '').trim().slice(0, 1000)
      if (!add) return res.status(400).json({ error: 'Nothing to save' })
      // منزيد سطر جديد بآخر الملاحظات، وما منمحي شي من يلّي كتبته الدكتورة
      await query("UPDATE patients SET medical_notes = CONCAT_WS('\\n', NULLIF(medical_notes, ''), ?) WHERE patient_id = ?", [add, id])
    } else {
      const notes = String(req.body.notes ?? '').trim().slice(0, 5000)
      const r = await query('UPDATE patients SET medical_notes = ? WHERE patient_id = ?', [notes || null, id])
      // ما تغيّر ولا سطر: المريض مش موجود -> 404
      if (r.affectedRows === 0) return res.status(404).json({ error: 'Patient not found' })
    }
    const [p] = await query('SELECT p.*, u.photo FROM patients p LEFT JOIN users u ON u.user_id = p.user_id WHERE p.patient_id = ?', [id])
    res.json(toWeb(p))
  } catch (e) { next(e) }
})

export default router
