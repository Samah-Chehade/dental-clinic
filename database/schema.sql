-- =====================================================================
--  Dental Clinic Booking System — database schema (MySQL 8)
--  LIU graduation project
--  Supervisor: Mohamad El Kadri
--
--  Creates the database "dental_clinic" and its 8 tables: the 7 tables of
--  the ERD and the "Description of Tables and Fields" document, plus the new
--  "reviews" table (patients rate a finished visit).
--  Run this file first, then seed.sql.
--  Safe to run again: it only creates what is missing and never deletes data.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS dental_clinic
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE dental_clinic;

-- ---------------------------------------------------------------------
-- 1. users: every account that can log in (patient, secretary, doctor)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id        INT AUTO_INCREMENT PRIMARY KEY,
  full_name      VARCHAR(100) NOT NULL,
  email          VARCHAR(100) NOT NULL UNIQUE,
  phone          VARCHAR(20)  NULL,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('patient','secretary','doctor') NOT NULL,
  photo          MEDIUMTEXT   NULL,  -- the photo as text (data:image/...;base64,...)
  theme_color    VARCHAR(10)  NOT NULL DEFAULT 'emerald',
  dark_mode      BOOLEAN      NOT NULL DEFAULT FALSE,
  is_verified    BOOLEAN      NOT NULL DEFAULT FALSE,
  verify_code    VARCHAR(6)   NULL,
  code_expires   DATETIME     NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------------------------------------------------------------------
-- 2. patients: the patient file (online account is optional)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS patients (
  patient_id     INT AUTO_INCREMENT PRIMARY KEY,
  user_id        INT NULL UNIQUE,
  full_name      VARCHAR(100) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  email          VARCHAR(100) NULL,
  date_of_birth  DATE NULL,
  gender         ENUM('male','female') NULL,
  medical_notes  TEXT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_patients_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 3. appointments: every booking
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS appointments (
  appointment_id INT AUTO_INCREMENT PRIMARY KEY,
  patient_id     INT NOT NULL,
  booked_by      INT NOT NULL,
  appt_date      DATE NOT NULL,
  appt_time      TIME NOT NULL,
  reason         VARCHAR(50) NOT NULL,
  status         ENUM('booked','in_clinic','done','cancelled') NOT NULL DEFAULT 'booked',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NULL ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_appt_patient
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_appt_booked_by
    FOREIGN KEY (booked_by) REFERENCES users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_appt_date (appt_date, appt_time)
);

-- ---------------------------------------------------------------------
-- 4. procedures: what the doctor did, on which tooth, and its price
--    procedure_name: Decay found, Healthy (findings, price 0, no payment),
--      Filling, Root canal, Crown, Veneer, Bridge, Implant, Extraction (one tooth),
--      Check-up, Cleaning, Whitening, Braces (upper|lower|both),
--      Braces adjustment, Braces removed (whole mouth: tooth_number is NULL)
--    A "Decay found" row counts as treated when a later row exists for the
--    same tooth (the website shows it crossed out with "Treated").
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS procedures (
  procedure_id    INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id  INT NOT NULL,
  received_by     INT NULL,
  tooth_number    TINYINT NULL,
  procedure_name  VARCHAR(50) NOT NULL,
  tooth_condition ENUM('healthy','decay','filled','extracted','rootcanal','crown','implant','veneer','bridge') NOT NULL DEFAULT 'healthy',
  notes           TEXT NULL,
  price           DECIMAL(8,2) NOT NULL,
  is_paid         BOOLEAN NOT NULL DEFAULT FALSE,
  paid_at         DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_proc_appointment
    FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_proc_received_by
    FOREIGN KEY (received_by) REFERENCES users(user_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT chk_tooth CHECK (tooth_number IS NULL OR tooth_number BETWEEN 11 AND 48),
  CONSTRAINT chk_price CHECK (price >= 0)
);

-- ---------------------------------------------------------------------
-- 5. reminders: record of every reminder sent for an appointment
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reminders (
  reminder_id     INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id  INT NOT NULL,
  sent_by         INT NULL,
  channel         ENUM('email','whatsapp') NOT NULL DEFAULT 'email',
  status          ENUM('sent','failed') NOT NULL,
  sent_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rem_appointment
    FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_rem_sent_by
    FOREIGN KEY (sent_by) REFERENCES users(user_id)
    ON DELETE SET NULL ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 6. chatbot_questions: questions and answers shown in the chatbot
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS chatbot_questions (
  question_id  INT AUTO_INCREMENT PRIMARY KEY,
  created_by   INT NOT NULL,
  question     VARCHAR(255) NOT NULL,
  answer       TEXT NOT NULL,
  link         VARCHAR(255) NULL,
  is_visible   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_faq_created_by
    FOREIGN KEY (created_by) REFERENCES users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE
);

-- ---------------------------------------------------------------------
-- 7. working_hours: one row per day of the week (1 = Monday … 7 = Sunday)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS working_hours (
  day_of_week  TINYINT PRIMARY KEY,
  updated_by   INT NOT NULL,
  day_name     VARCHAR(10) NOT NULL,
  is_open      BOOLEAN NOT NULL DEFAULT TRUE,
  open_time    TIME NULL,
  close_time   TIME NULL,
  CONSTRAINT fk_hours_updated_by
    FOREIGN KEY (updated_by) REFERENCES users(user_id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT chk_day CHECK (day_of_week BETWEEN 1 AND 7)
);

-- ---------------------------------------------------------------------
-- 8. reviews: a patient rates a finished visit (1 to 5 stars + comment).
--    New reviews are hidden until the doctor shows them on the website.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS reviews (
  review_id       INT AUTO_INCREMENT PRIMARY KEY,
  appointment_id  INT NOT NULL UNIQUE,
  patient_id      INT NOT NULL,
  rating          TINYINT NOT NULL,
  comment         VARCHAR(300) NULL,
  is_visible      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_review_appointment
    FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_review_patient
    FOREIGN KEY (patient_id) REFERENCES patients(patient_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5)
);
