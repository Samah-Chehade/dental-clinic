import { Routes, Route, Navigate } from 'react-router-dom'
import { PublicLayout, AuthLayout, PatientOnly, StaffLayout } from './components/Layouts'
import { Home, Login, Register, Verify, Forgot } from './pages/Public'
import { Book, MyAppointments, MyProfile } from './pages/Patient'
import { Dashboard, Calendar, Appointments, Patients, Reminders, Payments, Profile } from './pages/Staff'
import { DoctorOnly, PatientFiles, PatientFile, Income, WorkingHours, Secretary, ChatbotQuestions, Reviews } from './pages/Doctor'

const D = (el) => <DoctorOnly>{el}</DoctorOnly>

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Home />} />
        <Route element={<PatientOnly />}>
          <Route path="/book" element={<Book />} />
          <Route path="/my-appointments" element={<MyAppointments />} />
          <Route path="/my-profile" element={<MyProfile />} />
        </Route>
      </Route>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verify" element={<Verify />} />
        <Route path="/forgot" element={<Forgot />} />
      </Route>
      <Route path="/staff" element={<StaffLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="calendar" element={<Calendar />} />
        <Route path="appointments" element={<Appointments />} />
        <Route path="patients" element={<Patients />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="payments" element={<Payments />} />
        <Route path="profile" element={<Profile />} />
        <Route path="files" element={D(<PatientFiles />)} />
        <Route path="files/:id" element={D(<PatientFile />)} />
        <Route path="income" element={D(<Income />)} />
        <Route path="hours" element={D(<WorkingHours />)} />
        <Route path="secretary" element={D(<Secretary />)} />
        <Route path="chatbot" element={D(<ChatbotQuestions />)} />
        <Route path="reviews" element={D(<Reviews />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
