// ملف أسئلة الشات: الأسئلة والأجوبة اللي بتزيدها الدكتورة، وبيجاوب منها الشات
//   للكل: الأسئلة الظاهرة بس
//   للدكتورة: كل الأسئلة، زيادة، تعديل، ومحي
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()

// بتحوّل سطر من الداتابيز للشكل اللي بيستعمله الموقع
function toWeb(q) {
  return {
    id: q.question_id,
    question: q.question,
    answer: q.answer,
    link: q.link || '',
    visible: !!q.is_visible, // صفر أو واحد بيصيروا غلط أو صح
  }
}

// الفحوصات قبل الحفظ: بترجّع رسالة الخطأ، أو فاضي إذا كلّه منيح
function checkFaq(b) {
  const question = String(b.question || '').trim()
  const answer = String(b.answer || '').trim()
  const link = String(b.link || '').trim()
  // السؤال والجواب لازم
  if (!question || !answer) return 'Write the question and the answer'
  // السؤال ما بيساع أكتر من 255 حرف بالجدول
  if (question.length > 255) return 'The question is too long (255 characters at most)'
  // الرابط اختياري، بس إذا انكتب لازم يبلّش بـ http أو https
  if (link && !/^https?:\/\/\S+$/.test(link)) return 'The link must start with http:// or https://'
  if (link.length > 255) return 'The link is too long'
  return null
}


// الأسئلة الظاهرة بس: لأي حدا، حتى الزائر بلا تسجيل دخول
// الشات بيستعملها ليجاوب

router.get('/public', async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM chatbot_questions WHERE is_visible = TRUE ORDER BY question_id')
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})


// كل الأسئلة، حتى المخبّاية: الدكتورة بس

router.get('/', requireLogin('doctor'), async (req, res, next) => {
  try {
    const rows = await query('SELECT * FROM chatbot_questions ORDER BY question_id')
    res.json(rows.map(toWeb))
  } catch (e) { next(e) }
})


// زيادة سؤال: الدكتورة بس

router.post('/', requireLogin('doctor'), async (req, res, next) => {
  try {
    const problem = checkFaq(req.body)
    if (problem) return res.status(400).json({ error: problem })
    const b = req.body
    // منحفظ مين زاد السؤال من بطاقة الدخول
    const r = await query(
      'INSERT INTO chatbot_questions (created_by, question, answer, link, is_visible) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, String(b.question).trim(), String(b.answer).trim(), String(b.link || '').trim() || null, b.visible !== false])
    const [saved] = await query('SELECT * FROM chatbot_questions WHERE question_id = ?', [r.insertId])
    // ٢٠١ يعني انعمل شي جديد
    res.status(201).json(toWeb(saved))
  } catch (e) { next(e) }
})



// تعديل سؤال: الدكتورة بس

router.put('/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    const id = Number(req.params.id)
    const problem = checkFaq(req.body)
    if (problem) return res.status(400).json({ error: problem })
    const b = req.body
    const r = await query(
      'UPDATE chatbot_questions SET question = ?, answer = ?, link = ?, is_visible = ? WHERE question_id = ?',
      [String(b.question).trim(), String(b.answer).trim(), String(b.link || '').trim() || null, b.visible !== false, id])
    // ما في ولا صف، يعني السؤال مش موجود
    if (!r.affectedRows) return res.status(404).json({ error: 'Question not found' })
    const [saved] = await query('SELECT * FROM chatbot_questions WHERE question_id = ?', [id])
    res.json(toWeb(saved))
  } catch (e) { next(e) }
})

// محي سؤال: الدكتورة بس
router.delete('/:id', requireLogin('doctor'), async (req, res, next) => {
  try {
    const r = await query('DELETE FROM chatbot_questions WHERE question_id = ?', [Number(req.params.id)])
    if (!r.affectedRows) return res.status(404).json({ error: 'Question not found' })
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default router
