// connection pool to the MySQL database "dental_clinic".
import mysql from 'mysql2/promise'
import 'dotenv/config'


//msql.create.pool =>  My SQL افتح مجموعة خطوط مع 
export const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'dental_clinic',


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