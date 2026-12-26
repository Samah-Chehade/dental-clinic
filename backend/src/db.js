// connection pool to the MySQL database "dental_clinic".
import mysql from 'mysql2/promise'
import 'dotenv/config'


//msql.create.pool =>  My SQL افتح مجموعة خطوط مع 
// على اللابتوب: DB_USER. على Wasmer اسمو DB_USERNAME، فمنقبل الاتنين
const host = process.env.DB_HOST || '127.0.0.1'
// إذا الداتابيس مش على نفس الكمبيوتر (يعني على الـ hosting)، منستعمل اتصال مشفّر (SSL)
const isLocal = ['127.0.0.1', 'localhost'].includes(host)

export const dbOptions = {
  host,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'dental_clinic',
  ...(isLocal ? {} : { ssl: { rejectUnauthorized: false } }),
}

export const pool = mysql.createPool({
  ...dbOptions,


//إذا الـ 10 مشغولين، الطلب بيستنّى دورو بدل ما يفشل
  waitForConnections: true,


  connectionLimit: 10,

  dateStrings: true, // return DATE / DATETIME as text, e.g. "2026-12-07"
})



// query: takes a free line from the pool,
//  sends the SQL to MySQL,
//  waits for the answer,
//  and returns only the rows
export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params)
  return rows
}

// SQL  SELECT * FROM users WHERE email = ?   : السؤال، مثلًا 
// pool.query خود أي خط فاضي وابعت السؤال