// Dental Clinic Booking System: the server (Back End)
// Website (React)  <->  this server (Express)  <->  MySQL (dental_clinic)
import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { pool } from './db.js'
import { setupDatabase } from './setup-db.js'
import path from 'node:path'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import hoursRoutes from './routes/hours.js'
import patientRoutes from './routes/patients.js'
import appointmentRoutes from './routes/appointments.js'
import profileRoutes from './routes/profile.js'
import reviewRoutes from './routes/reviews.js'
import chatbotRoutes from './routes/chatbot.js'
// تذكير المواعيد بالإيميل كل يوم الساعة ٦
import reminderRoutes, { startReminders } from './routes/reminders.js'
// العلاجات والدفع
import treatmentRoutes from './routes/treatments.js'


// If JWT_SECRET is missing from .env,
//  stop the whole server — without it, 
// no login tokens can be created
if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET. Copy .env.example to .env and fill it in.')
  process.exit(1)
}

// app هون انعمل السيرفر، وسمّيناه 
// app. كل شي بعدو بيبلّش بـ 
const app = express()
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))

// reads the information the website
//  sends (like email and password) and puts it in req.body
app.use(express.json({ limit: '5mb' })) // photos come as text, so allow up to 5 MB

// GET /api/health -> 
// checks that the server can reach MySQL
//pool.query send the SQL to MySQL, wait for the answer, and return only the rows
app.get('/api/health', async (req, res) => {
  try {
    const [[row]] = await pool.query('SELECT COUNT(*) AS users FROM users')
    res.json({ server: 'ok', database: 'connected', users: row.users })
  } catch (e) {
    res.status(500).json({ server: 'ok', database: 'NOT connected', error: e.message })
  }
})

// example /api/auth/login =>auth.js
app.use('/api/auth', authRoutes)
app.use('/api/users', userRoutes)
app.use('/api/hours', hoursRoutes)
app.use('/api/patients', patientRoutes)
app.use('/api/appointments', appointmentRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/chatbot', chatbotRoutes)
app.use('/api/reminders', reminderRoutes)
app.use('/api/treatments', treatmentRoutes)

// على الـ hosting: السيرفر بيعرض الموقع كمان (فولدر frontend/dist بعد الـ build)
// على اللابتوب هالفولدر مش موجود، فما بيتغيّر شي
const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist')
if (fs.existsSync(site)) app.use(express.static(site))

//العنوان مش موجود (404)
app.use((req, res) => res.status(404).json({ error: 'Not found' }))

// Any unexpected error: log it here, send a short message to the website
app.use((err, req, res, next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server' })
})

const PORT = Number(process.env.PORT || 5050)
app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`)
  try {
    await pool.query('SELECT 1')
    // إذا الداتابيس فاضية (أوّل مرّة على الـ hosting)، منعمل الجداول
    await setupDatabase()
    console.log(`Connected to MySQL database "${process.env.DB_NAME || 'dental_clinic'}"`)
    // بعد ما تأكّدنا إنه MySQL شغّال، منشغّل التذكيرات
    startReminders()
  } catch (e) {
    console.error('Could not connect to MySQL:', e.message)
    console.error('Check DB_USER and DB_PASSWORD in .env, and that MySQL is running.')
  }
})
