// Sends the 6-digit verification code by email (Gmail).
import nodemailer from 'nodemailer'
import { fileURLToPath } from 'node:url'
import 'dotenv/config'

const user = process.env.MAIL_USER
const pass = process.env.MAIL_PASS

// transporter = logs in to the clinic Gmail with MAIL_USER and MAIL_PASS

// transporter = the part of the code that sends emails 
// (verification codes now, reminders )
const transporter = user && pass
  ? nodemailer.createTransport({ service: 'gmail', auth: { user, pass } })
  : null


// شكل الإيميلات: لون العيادة (Emerald) مع لمعة ثابتة على الشريط فوق
// السنّ الأبيض: صورة صغيرة بتنبعت جوّا الإيميل، لأنه Gmail ما بيقبل الأيقونات المرسومة بالكود
const TOOTH = fileURLToPath(new URL('./assets/tooth-white.png', import.meta.url))
const GREEN = '#059669'
const HEAD = `background-color:${GREEN};background-image:linear-gradient(115deg,#047857 0%,${GREEN} 38%,#6ee7b7 50%,${GREEN} 62%,#047857 100%);padding:14px 22px;color:#ffffff;font-size:16px`

export async function sendCode(to, code) {
  // No email settings yet: show the code in the terminal instead
  if (!transporter) {
    console.log(`\n  Verification code for ${to}: ${code}  (valid 10 minutes)\n`)
    return
  }
  
  try {
    await transporter.sendMail({
      from: `"Dental Clinic" <${user}>`,
      to,
      subject: 'Your Dental Clinic verification code',
      text: `Your verification code is ${code}. It is valid for 10 minutes.`,
      // نفس شكل إيميل التذكير: شريط أخضر لمّاع مع السنّ، والكود بصندوق بالنص
      html: `<div style="background:#eef2f7;padding:16px 0;font-family:Arial,Helvetica,sans-serif">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3e8ef">
          <div style="${HEAD}">
            <img src="cid:tooth" width="20" height="20" alt="" style="vertical-align:-4px;margin-right:6px"><b>Dental Clinic</b> <span style="opacity:.85">· Verify your email</span>
          </div>
          <div style="padding:20px 22px;color:#0f2233;font-size:15px;line-height:1.5">
            <p style="margin:0 0 12px">Welcome to <b style="color:${GREEN}">Dental Clinic</b>! Your verification code is:</p>
            <div style="background:#ecfdf5;border-radius:10px;padding:14px 16px;text-align:center">
              <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:${GREEN}">${code}</span>
            </div>
            <p style="margin:14px 0 0;color:#5b6575">It is valid for 10 minutes. If you did not create an account, you can ignore this email.</p>
          </div>
        </div>
      </div>`,
      attachments: [{ filename: 'tooth.png', path: TOOTH, cid: 'tooth' }],
    })
    console.log(`  Verification code sent by email to ${to}`)
  } catch (e) {
    // If Gmail refuses (wrong App Password...), still show the code so nobody is stuck
    console.error('  Could not send the email:', e.message)
    
    console.log(`  Verification code for ${to}: ${code}  (valid 10 minutes)\n`)
  }
}


// كود تغيير كلمة السر: نفس شكل إيميل التسجيل، بس الكلام غير
export async function sendResetCode(to, code) {
  // ما في إعدادات إيميل: منكتب الكود بالـ terminal
  if (!transporter) {
    console.log(`\n  Password reset code for ${to}: ${code}  (valid 10 minutes)\n`)
    return
  }

  try {
    await transporter.sendMail({
      from: `"Dental Clinic" <${user}>`,
      to,
      subject: 'Your Dental Clinic password reset code',
      text: `Your password reset code is ${code}. It is valid for 10 minutes.`,
      html: `<div style="background:#eef2f7;padding:16px 0;font-family:Arial,Helvetica,sans-serif">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3e8ef">
          <div style="${HEAD}">
            <img src="cid:tooth" width="20" height="20" alt="" style="vertical-align:-4px;margin-right:6px"><b>Dental Clinic</b> <span style="opacity:.85">· Reset your password</span>
          </div>
          <div style="padding:20px 22px;color:#0f2233;font-size:15px;line-height:1.5">
            <p style="margin:0 0 12px">We got a request to reset your password. Your code is:</p>
            <div style="background:#ecfdf5;border-radius:10px;padding:14px 16px;text-align:center">
              <span style="font-size:32px;font-weight:bold;letter-spacing:8px;color:${GREEN}">${code}</span>
            </div>
            <p style="margin:14px 0 0;color:#5b6575">It is valid for 10 minutes. If you did not ask for this, you can ignore this email and your password stays the same.</p>
          </div>
        </div>
      </div>`,
      attachments: [{ filename: 'tooth.png', path: TOOTH, cid: 'tooth' }],
    })
    console.log(`  Password reset code sent by email to ${to}`)
  } catch (e) {
    // إذا Gmail رفض، منكتب الكود بالـ terminal لحتى ما حدا يعلق
    console.error('  Could not send the email:', e.message)
    console.log(`  Password reset code for ${to}: ${code}  (valid 10 minutes)\n`)
  }
}

// تذكير الموعد: بيبعت إيميل للمريض قبل موعده بيوم
// بيرجّع 'sent' إذا انبعت، أو 'failed' إذا ما انبعت
export async function sendReminder({ to, name, date, time, reason }) {
  // منكتب التاريخ والساعة بشكل حلو: "Tuesday 22 December" و "10:30 AM"
  const day = new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  const [h, m] = time.split(':').map(Number)
  const hour = `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
  const first = name.split(' ')[0]

  // ما في إعدادات إيميل بالـ .env: منكتب بالـ terminal بس، ومنعتبره ما انبعت
  if (!transporter) {
    console.log(`  Reminder for ${to}: ${day} at ${hour} (not sent: no email settings)`)
    return 'failed'
  }

  try {
    await transporter.sendMail({
      from: `"Dental Clinic" <${user}>`,
      to,
      subject: `Reminder: your appointment tomorrow at ${hour}`,
      text: `Hi ${first}, this is a friendly reminder of your appointment tomorrow: ${day} at ${hour} (${reason}), Hamra Street, Bliss Building, 2nd floor, Beirut. To change or cancel, call us on 71209979. See you tomorrow, Dental Clinic`,
      html: `<div style="background:#eef2f7;padding:16px 0;font-family:Arial,Helvetica,sans-serif">
        <div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e3e8ef">
          <div style="${HEAD}">
            <img src="cid:tooth" width="20" height="20" alt="" style="vertical-align:-4px;margin-right:6px"><b>Dental Clinic</b> <span style="opacity:.85">· Appointment reminder</span>
          </div>
          <div style="padding:20px 22px;color:#0f2233;font-size:15px;line-height:1.5">
            <p style="margin:0 0 12px">Hi ${first}, this is a friendly reminder of your appointment <b style="color:${GREEN}">tomorrow</b>:</p>
            <div style="background:#ecfdf5;border-left:4px solid ${GREEN};border-radius:10px;padding:12px 16px">
              <div style="font-size:18px;font-weight:bold;color:${GREEN}">${day} · ${hour}</div>
              <div style="margin-top:4px;color:#3d4a5c">${reason} · Hamra Street, Bliss Building, 2nd floor, Beirut</div>
            </div>
            <p style="margin:14px 0 0">To change or cancel, call us on <b style="color:${GREEN}">71209979</b>.</p>
            <p style="margin:12px 0 0">See you tomorrow,<br><b style="color:${GREEN}">Dental Clinic</b></p>
          </div>
        </div>
      </div>`,
      attachments: [{ filename: 'tooth.png', path: TOOTH, cid: 'tooth' }],
    })
    console.log(`  Reminder sent to ${to}`)
    return 'sent'
  } catch (e) {
    // Gmail رفض (مثلاً App Password غلط): منسجّله إنه فشل
    console.error(`  Could not send the reminder to ${to}:`, e.message)
    return 'failed'
  }
}
