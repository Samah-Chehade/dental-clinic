-- =====================================================================
--  Dental Clinic Booking System: sample data (run AFTER schema.sql)
--  Safe to run again: it never deletes or duplicates data.
--
--  The dates use CURDATE(), so the data always looks current: some
--  appointments are today, some in the past months, and some next week.
--
--  Every account below has the password: 123456
--  (saved as a bcrypt hash, never as plain text)
--
--    doctor@clinic.com     Dr. Lara Khoury   (doctor / admin)
--    secretary@clinic.com  Nour Saad         (secretary)
--    sara@gmail.com        Sara Haddad       (patient)
--    mona@gmail.com        Mona Ali          (patient)
--    rami@gmail.com        Rami Khalil       (patient)
--
--  Reasons for a visit are only 'Check-up' or 'Cleaning': the patient does
--  not know the treatment; the doctor decides it after the check-up.
-- =====================================================================

USE dental_clinic;

-- MySQL Workbench blocks UPDATE without a key in WHERE ("safe update mode").
-- Turn it off while this file runs, and back on at the end.
SET SQL_SAFE_UPDATES = 0;

-- Safe to run again: nothing is deleted. "INSERT IGNORE" skips a row whose
-- id already exists, so the sample data is added only once and the real
-- accounts (registered on the website) are never touched.

SET @pw = '$2a$10$26uT.mLgi32HfSHOcSCP..aSfCWquZjwptM/PK8n2Wes/nAlZIMja';  -- "123456"

-- ---------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------
INSERT IGNORE INTO users (user_id, full_name, email, phone, password_hash, role, theme_color, dark_mode, is_verified, created_at) VALUES
 (1, 'Dr. Lara Khoury', 'doctor@clinic.com',    '03 111 222', @pw, 'doctor',    'ocean',  FALSE, TRUE, DATE_SUB(NOW(), INTERVAL 200 DAY)),
 (2, 'Nour Saad',       'secretary@clinic.com', '03 333 444', @pw, 'secretary', 'royal',  FALSE, TRUE, DATE_SUB(NOW(), INTERVAL 190 DAY)),
 (3, 'Sara Haddad',     'sara@gmail.com',       '70 123 456', @pw, 'patient',   'ocean',  FALSE, TRUE, DATE_SUB(NOW(), INTERVAL 150 DAY)),
 (4, 'Mona Ali',        'mona@gmail.com',       '71 234 567', @pw, 'patient',   'ocean',  FALSE, TRUE, DATE_SUB(NOW(), INTERVAL 120 DAY)),
 (5, 'Rami Khalil',     'rami@gmail.com',       '76 345 678', @pw, 'patient',   'ocean',  FALSE, TRUE, DATE_SUB(NOW(), INTERVAL 60 DAY));

-- ---------------------------------------------------------------------
-- patients (3 registered online, 3 added by the secretary by phone)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO patients (patient_id, user_id, full_name, phone, email, date_of_birth, gender, medical_notes, created_at) VALUES
 (1, 3,    'Sara Haddad',  '70 123 456', 'sara@gmail.com',  '1998-04-12', 'female', 'Allergic to penicillin.',        DATE_SUB(NOW(), INTERVAL 150 DAY)),
 (2, 4,    'Mona Ali',     '71 234 567', 'mona@gmail.com',  '1990-09-03', 'female', NULL,                             DATE_SUB(NOW(), INTERVAL 120 DAY)),
 (3, 5,    'Rami Khalil',  '76 345 678', 'rami@gmail.com',  '1985-01-25', 'male',   'Diabetes type 2.',               DATE_SUB(NOW(), INTERVAL 60 DAY)),
 (4, NULL, 'Karim Nassar', '03 456 789', NULL,              '1979-06-30', 'male',   'High blood pressure.',           DATE_SUB(NOW(), INTERVAL 140 DAY)),
 (5, NULL, 'Lina Farhat',  '70 567 890', 'lina@gmail.com',  '2001-11-18', 'female', NULL,                             DATE_SUB(NOW(), INTERVAL 90 DAY)),
 (6, NULL, 'Omar Daher',   '81 678 901', NULL,              '2012-02-07', 'male',   'Child patient, parent attends.', DATE_SUB(NOW(), INTERVAL 30 DAY));

-- ---------------------------------------------------------------------
-- appointments
--   booked_by = the patient's own account (3,4,5) or the secretary (2)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO appointments (appointment_id, patient_id, booked_by, appt_date, appt_time, reason, status, created_at) VALUES
 -- past months (done)
 ( 1, 1, 3, DATE_SUB(CURDATE(), INTERVAL 140 DAY), '10:00', 'Check-up',   'done', DATE_SUB(NOW(), INTERVAL 145 DAY)),
 ( 2, 4, 2, DATE_SUB(CURDATE(), INTERVAL 125 DAY), '11:30', 'Check-up'  , 'done', DATE_SUB(NOW(), INTERVAL 130 DAY)),
 ( 3, 2, 4, DATE_SUB(CURDATE(), INTERVAL 110 DAY), '09:30', 'Cleaning',   'done', DATE_SUB(NOW(), INTERVAL 115 DAY)),
 ( 4, 5, 2, DATE_SUB(CURDATE(), INTERVAL  85 DAY), '14:00', 'Check-up',    'done', DATE_SUB(NOW(), INTERVAL  88 DAY)),
 ( 5, 1, 3, DATE_SUB(CURDATE(), INTERVAL  70 DAY), '10:30', 'Check-up',    'done', DATE_SUB(NOW(), INTERVAL  75 DAY)),
 ( 6, 3, 5, DATE_SUB(CURDATE(), INTERVAL  55 DAY), '12:00', 'Check-up',   'done', DATE_SUB(NOW(), INTERVAL  58 DAY)),
 ( 7, 4, 2, DATE_SUB(CURDATE(), INTERVAL  40 DAY), '15:00', 'Check-up',    'done', DATE_SUB(NOW(), INTERVAL  42 DAY)),
 ( 8, 6, 2, DATE_SUB(CURDATE(), INTERVAL  25 DAY), '09:00', 'Check-up',   'done', DATE_SUB(NOW(), INTERVAL  27 DAY)),
 ( 9, 2, 4, DATE_SUB(CURDATE(), INTERVAL  12 DAY), '13:30', 'Check-up',    'done', DATE_SUB(NOW(), INTERVAL  15 DAY)),
 (10, 3, 5, DATE_SUB(CURDATE(), INTERVAL   5 DAY), '11:00', 'Check-up'  , 'done', DATE_SUB(NOW(), INTERVAL   8 DAY)),
 (11, 5, 2, DATE_SUB(CURDATE(), INTERVAL   3 DAY), '16:00', 'Check-up',  'cancelled', DATE_SUB(NOW(), INTERVAL 6 DAY)),
 -- today
 (12, 1, 3, CURDATE(), '09:00', 'Check-up',  'done',      DATE_SUB(NOW(), INTERVAL 4 DAY)),
 (13, 4, 2, CURDATE(), '10:30', 'Cleaning',  'in_clinic', DATE_SUB(NOW(), INTERVAL 3 DAY)),
 (14, 2, 4, CURDATE(), '12:00', 'Check-up', 'booked',    DATE_SUB(NOW(), INTERVAL 2 DAY)),
 (15, 6, 2, CURDATE(), '15:00', 'Check-up',   'booked',    DATE_SUB(NOW(), INTERVAL 1 DAY)),
 -- coming days
 (16, 3, 5, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '09:30', 'Check-up', 'booked', DATE_SUB(NOW(), INTERVAL 2 DAY)),
 (17, 5, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '11:00', 'Cleaning',  'booked', DATE_SUB(NOW(), INTERVAL 1 DAY)),
 (18, 1, 3, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '14:30', 'Check-up',   'booked', NOW()),
 (19, 4, 2, DATE_ADD(CURDATE(), INTERVAL 8 DAY), '10:00', 'Check-up',  'booked', NOW());

-- Appointment updated_at: set for the sample ones (1-19) whose status changed
UPDATE appointments SET updated_at = TIMESTAMP(appt_date, appt_time) WHERE appointment_id BETWEEN 1 AND 19 AND status IN ('done','in_clinic');
UPDATE appointments SET updated_at = DATE_SUB(NOW(), INTERVAL 4 DAY) WHERE appointment_id BETWEEN 1 AND 19 AND status = 'cancelled';

-- ---------------------------------------------------------------------
-- procedures (tooth numbers use FDI: 11–48; NULL = whole mouth)
--   received_by = 2 (the secretary) once paid
-- ---------------------------------------------------------------------
INSERT IGNORE INTO procedures (procedure_id, appointment_id, received_by, tooth_number, procedure_name, tooth_condition, notes, price, is_paid, paid_at, created_at) VALUES
 (1,  1, 2, 16,   'Check-up',   'decay',     'Small decay on 16, filling needed next visit.', 30.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 140 DAY), '10:40'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 140 DAY), '10:30')),
 (2,  2, 2, 38,   'Extraction', 'extracted', 'Wisdom tooth removed. Antibiotics for 5 days.', 120.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 125 DAY), '12:20'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 125 DAY), '12:10')),
 (3,  3, 2, NULL, 'Cleaning',   'healthy',   'Full cleaning and polishing.', 50.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 110 DAY), '10:10'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 110 DAY), '10:00')),
 (4,  4, 2, 26,   'Filling',    'filled',    'Composite filling.', 80.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 85 DAY), '14:50'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 85 DAY), '14:40')),
 (5,  5, 2, 16,   'Filling',    'filled',    'Composite filling, upper right.\nPatient felt sensitivity, check again next visit.', 80.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 70 DAY), '11:15'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 70 DAY), '11:05')),
 (6,  6, 2, 46,   'Check-up',   'decay',     'Decay starting on 46.', 30.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 55 DAY), '12:30'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 55 DAY), '12:25')),
 (7,  7, 2, 36,   'Filling',    'filled',    NULL, 90.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '15:40'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 40 DAY), '15:35')),
 (8,  8, 2, NULL, 'Check-up',   'healthy',   'All teeth healthy.', 25.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 25 DAY), '09:30'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 25 DAY), '09:25')),
 (9,  9, 2, 24,   'Filling',    'filled',    NULL, 85.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 12 DAY), '14:15'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 12 DAY), '14:10')),
 (10, 10, 2, 46,   'Extraction', 'extracted', 'Tooth could not be saved.', 110.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:45'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 5 DAY), '11:40')),
 -- today: one paid, one waiting for payment
 (11, 12, 2, NULL, 'Check-up',   'healthy',   NULL, 30.00, TRUE,
   TIMESTAMP(CURDATE(), '09:35'), TIMESTAMP(CURDATE(), '09:30')),
 (12, 13, NULL, NULL, 'Cleaning', 'healthy',  'Cleaning done, paying at reception.', 50.00, FALSE,
   NULL, TIMESTAMP(CURDATE(), '11:00'));

-- ---------------------------------------------------------------------
-- reminders (automatic emails sent the evening before at 18:00)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO reminders (reminder_id, appointment_id, sent_by, channel, status, sent_at) VALUES
 (1,  9, NULL, 'email', 'sent',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 13 DAY), '18:00')),
 (2, 10, NULL, 'email', 'sent',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  6 DAY), '18:00')),
 (3, 12, NULL, 'email', 'sent',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  1 DAY), '18:00')),
 (4, 13, NULL, 'email', 'sent',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  1 DAY), '18:00')),
 (5, 14, NULL, 'email', 'sent',   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  1 DAY), '18:00')),
 (6, 15, NULL, 'email', 'failed', TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  1 DAY), '18:00'));

-- ---------------------------------------------------------------------
-- chatbot_questions (added by the doctor)
-- ---------------------------------------------------------------------
INSERT IGNORE INTO chatbot_questions (question_id, created_by, question, answer, link, is_visible, created_at) VALUES
 (1, 1, 'Where are you?', 'We are in Beirut, Hamra Street, 2nd floor.', 'https://maps.google.com', TRUE, DATE_SUB(NOW(), INTERVAL 100 DAY)),
 (2, 1, 'What are your working hours?', 'Monday to Friday 9:00 to 17:00, Saturday 9:00 to 13:00. Closed on Sunday.', NULL, TRUE, DATE_SUB(NOW(), INTERVAL 100 DAY)),
 (3, 1, 'How much is a check-up?', 'A check-up costs $30. Cleaning starts from $50.', NULL, TRUE, DATE_SUB(NOW(), INTERVAL 90 DAY)),
 (4, 1, 'How can I cancel my appointment?', 'Open "My Appointments" and press Cancel, or call the clinic.', NULL, TRUE, DATE_SUB(NOW(), INTERVAL 80 DAY)),
 (5, 1, 'Do you treat children?', 'Yes, we treat children from 4 years old.', NULL, TRUE, DATE_SUB(NOW(), INTERVAL 20 DAY)),
 (6, 1, 'Do you accept insurance?', 'Not yet. Payment is at reception after the visit.', NULL, FALSE, DATE_SUB(NOW(), INTERVAL 5 DAY));

-- ---------------------------------------------------------------------
-- working_hours (1 = Monday … 7 = Sunday), set by the doctor
-- ---------------------------------------------------------------------
INSERT IGNORE INTO working_hours (day_of_week, updated_by, day_name, is_open, open_time, close_time) VALUES
 (1, 1, 'Monday',    TRUE,  '09:00', '17:00'),
 (2, 1, 'Tuesday',   TRUE,  '09:00', '17:00'),
 (3, 1, 'Wednesday', TRUE,  '09:00', '17:00'),
 (4, 1, 'Thursday',  TRUE,  '09:00', '17:00'),
 (5, 1, 'Friday',    TRUE,  '09:00', '17:00'),
 (6, 1, 'Saturday',  TRUE,  '09:00', '13:00'),
 (7, 1, 'Sunday',    FALSE, NULL,    NULL);

-- ---------------------------------------------------------------------
-- reviews (only for appointments with status 'done')
-- ---------------------------------------------------------------------
INSERT IGNORE INTO reviews (appointment_id, patient_id, rating, comment, is_visible, created_at) VALUES
 ( 1, 1, 5, 'Dr. Lara was so gentle, I did not feel any pain. Highly recommend!', TRUE,  TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 139 DAY), '19:10')),
 ( 3, 2, 4, 'Clean clinic and very kind staff. Booking online was easy.',        TRUE,  TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 109 DAY), '20:05')),
 ( 4, 5, 5, 'Best dentist in Beirut, my teeth look amazing.',                     TRUE,  TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  84 DAY), '18:30')),
 ( 6, 3, 5, 'Very professional, explained everything clearly.',                  TRUE,  TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  54 DAY), '21:00')),
 ( 9, 2, 4, NULL,                                                                TRUE,  TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL  11 DAY), '17:45')),
 (10, 3, 3, 'Good work but I waited 20 minutes before my turn.',                 FALSE, TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL   4 DAY), '19:20'));

-- ---------------------------------------------------------------------
-- findings: what the doctor saw on a tooth. Price 0, nothing to pay,
-- so they never appear on the secretary's Payments page.
-- ---------------------------------------------------------------------
INSERT IGNORE INTO procedures (procedure_id, appointment_id, received_by, tooth_number, procedure_name, tooth_condition, notes, price, is_paid, paid_at, created_at) VALUES
 (13, 12, NULL, 27, 'Decay found', 'decay', 'Small decay on 27, filling next visit.', 0.00, TRUE, NULL, TIMESTAMP(CURDATE(), '09:25')),
 (14,  8, NULL, NULL, 'Braces (both)', 'healthy', 'Upper and lower braces fitted. Adjustment every month.', 1500.00, TRUE,
   TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 25 DAY), '10:05'), TIMESTAMP(DATE_SUB(CURDATE(), INTERVAL 25 DAY), '10:00'));

SET SQL_SAFE_UPDATES = 1;
