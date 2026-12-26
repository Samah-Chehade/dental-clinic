// تجهيز الداتابيس أوّل مرّة على الـ hosting
// إذا جدول users مش موجود (يعني الداتابيس فاضية)، منشغّل schema.sql وبعدها seed.sql
// إذا الجداول موجودة، ما منعمل شي أبداً، فما في خطر نمحي داتا
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'
import { pool, dbOptions } from './db.js'

// مكان فولدر database (من backend/src منطلع خطوتين لفوق)
const here = path.dirname(fileURLToPath(import.meta.url))
const dbFolder = path.join(here, '../../database')

// منقرا ملف SQL ومنشيل منّو سطور CREATE DATABASE و USE
// لأنّه على الـ hosting الداتابيس جاهزة واسمها مختلف
function readSql(file) {
  const text = fs.readFileSync(path.join(dbFolder, file), 'utf8')
  return text
    .replace(/CREATE DATABASE[\s\S]*?;/gi, '')
    .replace(/^\s*USE\s+\w+\s*;/gim, '')
}

export async function setupDatabase() {
  // هل جدول users موجود؟
  const [rows] = await pool.query("SHOW TABLES LIKE 'users'")
  if (rows.length) return // الداتابيس جاهزة، ما منعمل شي

  console.log('Empty database: creating the tables (schema.sql) and sample data (seed.sql)...')
  // اتصال خاص بيقبل أكتر من أمر SQL بنفس المرّة (multipleStatements)
  const conn = await mysql.createConnection({ ...dbOptions, multipleStatements: true })
  try {
    await conn.query(readSql('schema.sql'))
    await conn.query(readSql('seed.sql'))
    console.log('Database is ready. Remember to change the doctor and secretary passwords.')
  } finally {
    await conn.end()
  }
}
