

//حسابات بتتحكّم فيها الدكتورة: حساب السكرتيرة (عرض، زيادة، تعديل، محي)


import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'
const router = Router()


// عرض حسابات السكرتيرة: الدكتورة بس
router.get('/secretaries', requireLogin('doctor'), async (req, res, next) => {
  try {
    // منجيب الرقم والاسم والإيميل بس، بلا الباسورد
    const rows = await query("SELECT user_id AS id, full_name AS name, email, photo FROM users WHERE role = 'secretary' ORDER BY user_id")
    res.json(rows)
  } catch (e) { next(e) }
})


// زيادة حساب سكرتيرة: بيبعت الاسم والإيميل والباسورد. , الدكتورة بس
router.post('/secretary', requireLogin('doctor'), async (req, res, next) => {
  try {
    const { name = '', email = '', password = '' } = req.body
    const mail = email.trim().toLowerCase()
    // الاسم والإيميل لازم يكونوا معبّايين
    if (!name.trim() || !mail) return res.status(400).json({ error: 'Please fill in all fields' })
    // الباسورد 6 أحرف أقلّه
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
    // الإيميل مستعمل من قبل؟
    const exists = await query('SELECT user_id FROM users WHERE email = ?', [mail])
    if (exists.length) return res.status(409).json({ error: 'This email is already used' })
    // تشفير الباسورد قبل الحفظ
    const hash = await bcrypt.hash(password, 10)
    // الدكتورة هي اللي عملته، فبيكون مفعّل من الأوّل بلا كود
    const r = await query("INSERT INTO users (full_name, email, password_hash, role, is_verified, theme_color) VALUES (?, ?, ?, 'secretary', TRUE, 'emerald')", [name.trim(), mail, hash])
    // ٢٠١ يعني انعمل شي جديد
    res.status(201).json({ id: r.insertId, name: name.trim(), email: mail })
  } catch (e) { next(e) }
})


// تعديل حساب السكرتيرة: الدكتورة بس
// بيغيّر الاسم والإيميل، والباسورد بيتغيّر بس إذا انكتب واحد جديد
router.put('/secretary/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    // رقم الحساب من العنوان
    const id = Number(req.params.id)
    const { name = '', email = '', password = '' } = req.body
    const mail = email.trim().toLowerCase()
    if (!name.trim() || !mail) return res.status(400).json({ error: 'Please fill in the name and email' })
    // إذا انكتب باسورد جديد، لازم يكون 6 أحرف أقلّه
    if (password && password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
    // منتأكّد إنه هالحساب موجود وإنه سكرتيرة
    const [s] = await query("SELECT user_id FROM users WHERE user_id = ? AND role = 'secretary'", [id])
    if (!s) return res.status(404).json({ error: 'Secretary not found' })
    // الإيميل الجديد مستعمل بحساب تاني؟
    const used = await query('SELECT user_id FROM users WHERE email = ? AND user_id <> ?', [mail, id])
    if (used.length) return res.status(409).json({ error: 'This email is already used' })
    if (password) {
      // في باسورد جديد: منشفّره ومنحدّثه مع الاسم والإيميل
      const hash = await bcrypt.hash(password, 10)
      await query('UPDATE users SET full_name = ?, email = ?, password_hash = ? WHERE user_id = ?', [name.trim(), mail, hash, id])
    } else {
      // ما في باسورد جديد: منحدّث الاسم والإيميل بس، والباسورد القديم بيضل
      await query('UPDATE users SET full_name = ?, email = ? WHERE user_id = ?', [name.trim(), mail, id])
    }
    res.json({ id, name: name.trim(), email: mail })
  } catch (e) { next(e) }
})


router.delete('/secretary/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const r = await query("DELETE FROM users WHERE user_id = ? AND role = 'secretary'", [id])
    // ما انمحى ولا صف، يعني الحساب مش موجود
    if (!r.affectedRows) return res.status(404).json({ error: 'Secretary not found' })
    res.json({ ok: true })
  } catch (e) {
    // الداتابيز بيرفض المحي إذا السكرتيرة حاجزة مواعيد، لحتى ما تضيع المواعيد
    if (e.code === 'ER_ROW_IS_REFERENCED_2') return res.status(409).json({ error: 'This secretary has booked appointments, so the account cannot be deleted. Use Edit to give it to someone else.' })
    next(e)
  }
})

export default router