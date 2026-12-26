// Starting data only. No sample patients, appointments or payments.
// Everything else is added from the app and saved in this browser
// until the MySQL backend replaces it.

// The doctor (admin) account. The doctor creates the secretary account,
// and patients register themselves.
export const users = [
  { id: 1, role: 'doctor', name: 'Dr. Lara Khoury', email: 'doctor@clinic.com', phone: '', password: '123456', photo: null, theme: 'ocean', dark: false },
]

// Default clinic hours. The doctor can change them on the Working Hours page.
export const workingHours = [
  { day: 'Monday', open: true, from: '09:00', to: '17:00' },
  { day: 'Tuesday', open: true, from: '09:00', to: '17:00' },
  { day: 'Wednesday', open: true, from: '09:00', to: '17:00' },
  { day: 'Thursday', open: true, from: '09:00', to: '17:00' },
  { day: 'Friday', open: true, from: '09:00', to: '17:00' },
  { day: 'Saturday', open: true, from: '09:00', to: '13:00' },
  { day: 'Sunday', open: false, from: '09:00', to: '13:00' },
]

// Reasons a patient can choose when booking. Kept to two on purpose: the patient
// does not know what treatment they need; the doctor decides after the check-up.
export const reasons = ['Check-up', 'Cleaning']
export const reasonInfo = {
  'Check-up': 'Pain, a problem, or a general check. The doctor examines and decides.',
  Cleaning: 'Scaling and polishing to keep teeth clean and healthy.',
}
