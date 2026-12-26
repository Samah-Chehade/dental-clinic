// routes/profile.js: "My Profile" (the doctor or the secretary changes their own account)
//   PUT /api/profile   { name, email, phone, photo, theme, dark }   -> saves them in the users table
import { Router } from 'express'
import { query } from '../db.js'
import { requireLogin } from '../middleware/auth.js'

const router = Router()
//why add routers ??
//router.put()
//router.get()
//router.post()
//router.delete()

// toWeb: what the website receives (never the password hash or the code)

function toWeb(u) {
  // u user obiect from the database (table users)
  return {
    id: u.user_id,
    name: u.full_name,
    email: u.email,
    phone: u.phone || '',
    // '' => u.phonr =null
    role: u.role,
    
    photo: u.photo,
    theme: u.theme_color,
    dark: !!u.dark_mode, 
    // !!  => boolean  true =1 , faldse =0
  }
}


// PUT /api/profile   (anyone logged in, only their OWN account)
// The page can send all the fields or only one (for example only { theme }).


//put =>  حديث معلومات موجودة مسبقا
router.put('/', requireLogin(), async (req, res, next) => {
  try {
    // 1. the account of the person in the token (never an id sent by the page)
    const [u] = await query('SELECT * FROM users WHERE user_id = ?', [req.user.id])
    if (!u) return res.status(404).json({ error: 'Account not found' })

    // 2. keep the old value of every field the page did not send

  //إذا المستخدم غيّر حقل واحد، ما لازم نخسر باقي المعلومات القديمة
    const b = req.body
    //condition ? value_if_true : value_if_false

    const name = b.name !== undefined ? String(b.name).trim() : u.full_name
    const email = b.email !== undefined ? String(b.email).trim().toLowerCase() : u.email
    //إذا بعت رقم جديد، منستخدمه
//إذا ما بعت، منحتفظ بالرقم القديم
    const phone = b.phone !== undefined ? String(b.phone).trim() : u.phone
    const photo = b.photo !== undefined ? b.photo : u.photo
    const theme = b.theme !== undefined ? String(b.theme).slice(0, 10) : u.theme_color
    const dark = b.dark !== undefined ? !!b.dark : !!u.dark_mode

    // 3. checks -> 400
    if (!name) return res.status(400).json({ error: 'Please write your name' })
      //وظيفته يفحص شكل الإيميل
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Please write a valid email' })
    // the photo is saved as text ("data:image/png;base64,..."), or null when removed
    // منفحص الصورة بس إذا انبعتت صورة جديدة، مش الصورة القديمة المحفوظة
    if (b.photo !== undefined && photo !== null && !/^data:image\/(png|jpe?g);base64,/.test(photo)) return res.status(400).json({ error: 'Only JPG or PNG' })




    // 4. التأكد إن الإيميل مش مستخدم

    const used = await query('SELECT user_id FROM users WHERE email = ? AND user_id <> ?', [email, u.user_id])
    if (used.length) return res.status(409).json({ error: 'This email is used by another account' })

    // 5. save
    await query(
      // update users , set change full name and email and phone and photo....
      // where  =>حدّد أي حساب بدنا نعدّل
      'UPDATE users SET full_name = ?, email = ?, phone = ?, photo = ?, theme_color = ?, dark_mode = ? WHERE user_id = ?',
      [name, email, phone || null, photo, theme, dark, u.user_id])

      
    // اسم المريض وتلفونه وإيميله موجودين كمان بملفّه، فمنغيّرهن هونيك كمان لحتى يضلّوا متل بعض
    if (u.role === 'patient') {
     // patients  حدّث اسم المريض وهاتفه وإيميله بجدول 
      await query('UPDATE patients SET full_name = ?, phone = ?, email = ? WHERE user_id = ?', [name, phone || '', email, u.user_id])
    }
//لمعلومات بعد التحديث
    const [updated] = await query('SELECT * FROM users WHERE user_id = ?', [u.user_id])
    res.json(toWeb(updated))
  } catch (e) { next(e) }
})

export default router
