


// ملف الدخول والتسجيل: تسجيل حساب جديد، تفعيله بكود عالإيميل، إعادة بعت الكود، وتسجيل الدخول
import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { pool, query } from '../db.js'
// بيعمل بطاقة الدخول (التوكن): فيها رقم الحساب ونوعه،   وبتضل صالحة 8 ساعات
import { makeToken } from '../middleware/auth.js'

import { sendCode, sendResetCode } from '../mailer.js'

const router = Router()

// شو بيوصل للموقع عن المستخدم: بتاخد سطر المستخدم الكامل من جدول المستخدمين
// وبترجّع بس اللي بيحتاجه الموقع. الباسورد المشفّر والكود ما بيطلعوا من السيرفر أبدًا
async function publicUser(u) {

// علامة السؤال متل "إذا" : إذا نوع المستخدم مريض، جيب رقم ملفّه من جدول المرضى، وإلّا خلّيها فاضية
  const [p] = u.role === 'patient' ? await query('SELECT patient_id FROM patients WHERE user_id = ?', [u.user_id]) : []
  return {
    id: u.user_id,
    name: u.full_name,
    email: u.email,
    phone: u.phone || '',
    role: u.role,
    photo: u.photo,
    theme: u.theme_color,
    dark: !!u.dark_mode,
    is_verified: !!u.is_verified,
    patientId: p ? p.patient_id : null,
  }
}


// كود عشوائي من 6 أرقام، دايمًا بين 100000 و 999999
const newCode = () => String(Math.floor(100000 + Math.random() * 900000))


// تسجيل الدخول: بيبعت الإيميل والباسورد
// ما بيزيد شي بالداتابيز، بس بيفحص وبيرجّع التوكن

router.post('/login', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body

    // منجيب الحساب حسب الإيميل (حروف صغيرة وبلا مسافات)
    const [u] = await query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()])
    // بي كريبت بيقارن الباسورد اللي انكتب مع المشفّر المحفوظ
    // نفس الرسالة للإيميل الغلط وللباسورد الغلط، لحتى ما حدا يعرف أيّا إيميلات موجودة عنّا
    if (!u || !(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: 'Wrong email or password' })
    // الحساب لسّا ما تفعّل بالكود
    if (!u.is_verified) return res.status(403).json({ error: 'Please verify your email first', needsVerify: true, email: u.email })
    // كلّه صح: منرجّع التوكن ومعلومات المستخدم بلا الباسورد
    res.json({ token: makeToken(u), user: await publicUser(u) })
  } catch (e) { next(e) }
})


// التسجيل: بيبعت الاسم والإيميل والتلفون والباسورد
// بيعمل الحساب بجدول المستخدمين وملف المريض بجدول المرضى سوا

router.post('/register', async (req, res, next) => {
  const { name = '', email = '', phone = '', password = '' } = req.body
  const mail = email.trim().toLowerCase()
  // الاسم والإيميل والتلفون لازم يكونوا معبّايين
  if (!name.trim() || !mail || !phone.trim()) return res.status(400).json({ error: 'Please fill in all fields' })
  // شكل الإيميل لازم يكون صح: شي @ شي . شي
  if (!/^\S+@\S+\.\S+$/.test(mail)) return res.status(400).json({ error: 'Please write a valid email' })
  // الباسورد 6 أحرف أقلّه
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })

  // منستعمل خط واحد مع الداتابيز لكل العملية
  const conn = await pool.getConnection()
  try {
    // الإيميل موجود من قبل؟
    const [exists] = await conn.query('SELECT user_id, is_verified FROM users WHERE email = ?', [mail])
    // تشفير الباسورد: الرقم 10 هو قوّة التشفير. اللي بينحفظ هو المشفّر، مش الباسورد نفسه
    const hash = await bcrypt.hash(password, 10)
    const code = newCode()

    if (exists.length) {
      // الإيميل محجوز ومفعّل: هيدا حساب حقيقي
      if (exists[0].is_verified) return res.status(409).json({ error: 'This email is already registered. Please log in.' })
      // سجّل قبل بس ما فعّل: منحدّث معلوماته ومنبعتله كود جديد
      await conn.beginTransaction()
      await conn.query(
        `UPDATE users SET full_name = ?, phone = ?, password_hash = ?, verify_code = ?, code_expires = DATE_ADD(NOW(), INTERVAL 10 MINUTE)
         WHERE user_id = ?`,
        [name.trim(), phone.trim(), hash, code, exists[0].user_id])
      await conn.query('UPDATE patients SET full_name = ?, phone = ? WHERE user_id = ?', [name.trim(), phone.trim(), exists[0].user_id])
      await conn.commit()
      await sendCode(mail, code)
      return res.status(201).json({ email: mail, message: 'A new code was sent.' })
    }

    // حساب جديد: الصفّين بينحفظوا سوا أو ولا واحد
    await conn.beginTransaction()
    // الحساب: نوعه مريض، مش مفعّل، والكود بيخلص بعد 10 دقايق
    const [r] = await conn.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role, is_verified, verify_code, code_expires, theme_color)
       VALUES (?, ?, ?, ?, 'patient', FALSE, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE), 'emerald')`,
      [name.trim(), mail, phone.trim(), hash, code])
    // ملف المريض، مربوط بالحساب برقمه الجديد
    await conn.query('INSERT INTO patients (user_id, full_name, phone, email) VALUES (?, ?, ?, ?)', [r.insertId, name.trim(), phone.trim(), mail])
    await conn.commit()
// commit save all 

    // منبعت الكود عالإيميل
    await sendCode(mail, code)
    res.status(201).json({ email: mail, message: 'Account created. Check the code.' })
  } catch (e) {
    // إذا صار غلط بالنص، منرجّع كل شي متل ما كان
    await conn.rollback().catch(() => {})
    next(e)
  } finally {
    // منرجّع الخط للداتابيز
    conn.release()
  }
})


// تأكيد الإيميل: بيبعت الإيميل والكود

router.post('/verify', async (req, res, next) => {
  try {
    const { email = '', code = '' } = req.body
    const [u] = await query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()])
    // ما في حساب بهالإيميل
    if (!u) return res.status(404).json({ error: 'Account not found' })
    // مفعّل من قبل: منرجّع التوكن على طول
    if (u.is_verified) return res.json({ token: makeToken(u), user: await publicUser(u) })
    // الكود غلط
    if (!u.verify_code || u.verify_code !== String(code)) return res.status(400).json({ error: 'Wrong code' })
    // الكود خلص وقته (10 دقايق)
    if (new Date(u.code_expires.replace(' ', 'T')) < new Date()) return res.status(400).json({ error: 'The code expired. Press "Send again".' })
    // كلّه صح: الحساب بيتفعّل، والكود بينمحى لحتى ما ينستعمل مرّة تانية
    await query('UPDATE users SET is_verified = TRUE, verify_code = NULL, code_expires = NULL WHERE user_id = ?', [u.user_id])
    u.is_verified = 1
    res.json({ token: makeToken(u), user: await publicUser(u) })
  } catch (e) { next(e) }
})


// إعادة بعت الكود: إذا الكود ما وصل أو خلص وقته، بيبعت كود جديد عالإيميل

router.post('/resend', async (req, res, next) => {
  try {
    const mail = (req.body.email || '').trim().toLowerCase()
    const [u] = await query('SELECT user_id, is_verified FROM users WHERE email = ?', [mail])
    // ما في حساب أو مفعّل من قبل: منرجّع تمام بلا ما نعمل شي، لحتى ما حدا يعرف إذا الإيميل موجود
    if (!u || u.is_verified) return res.json({ ok: true })
    // كود جديد مع 10 دقايق جداد
    const code = newCode()
    await query('UPDATE users SET verify_code = ?, code_expires = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE user_id = ?', [code, u.user_id])
    await sendCode(mail, code)
    res.json({ ok: true })
  } catch (e) { next(e) }
})


// ---------------------------------------------------------------
// نسيت كلمة السر: خطوتين
// 1. POST /api/auth/forgot  { email }  -> منبعت كود 6 أرقام عالإيميل
// 2. POST /api/auth/reset   { email, code, password }  -> منغيّر كلمة السر
// منستعمل نفس الخانات تبع كود التسجيل (verify_code و code_expires)، فما في شي جديد بالداتابيز
// ---------------------------------------------------------------
router.post('/forgot', async (req, res, next) => {
  try {
    const mail = (req.body.email || '').trim().toLowerCase()
    const [u] = await query('SELECT user_id, is_verified FROM users WHERE email = ?', [mail])
    // منرجّع نفس الجواب دايماً، لحتى ما حدا يعرف إذا هيدا الإيميل عنّا أو لأ
    if (!u || !u.is_verified) return res.json({ ok: true })
    const code = newCode()
    await query('UPDATE users SET verify_code = ?, code_expires = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE user_id = ?', [code, u.user_id])
    await sendResetCode(mail, code)
    res.json({ ok: true })
  } catch (e) { next(e) }
})

router.post('/reset', async (req, res, next) => {
  try {
    const { email = '', code = '', password = '' } = req.body
    // كلمة السر الجديدة 6 أحرف أو أكتر -> وإلّا 400
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' })
    const [u] = await query('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()])
    // الحساب لازم يكون موجود ومأكَّد، والكود نفسه يلّي بعتناه
    if (!u || !u.is_verified || !u.verify_code || u.verify_code !== String(code)) return res.status(400).json({ error: 'Wrong code' })
    // الكود بيخلص بعد 10 دقايق
    if (new Date(u.code_expires.replace(' ', 'T')) < new Date()) return res.status(400).json({ error: 'The code expired. Press "Send again".' })
    // منحفظ كلمة السر الجديدة مشفّرة بالـ bcrypt، ومنمحي الكود لحتى ما ينستعمل مرّة تانية
    const hash = await bcrypt.hash(password, 10)
    await query('UPDATE users SET password_hash = ?, verify_code = NULL, code_expires = NULL WHERE user_id = ?', [hash, u.user_id])
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default router