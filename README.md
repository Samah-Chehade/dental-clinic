# 🦷 Dental Clinic Booking System

A web system for a small dental clinic. Patients book appointments online, the secretary manages the daily schedule and payments, and the dentist keeps digital patient records with a dental chart. Patients get an automatic email reminder the day before their visit.

Senior project (CSCI490), Lebanese International University.

![Home page with the chatbot](docs/screenshots/home.png)

## Screenshots

| Booking an appointment | Doctor dashboard |
| --- | --- |
| ![Booking](docs/screenshots/booking.png) | ![Doctor dashboard](docs/screenshots/doctor-dashboard.png) |

| Patient file and dental chart | Payments |
| --- | --- |
| ![Dental chart](docs/screenshots/dental-chart.png) | ![Payments](docs/screenshots/payments.png) |

| Reminder email (sent at 4 PM the day before) |
| --- |
| ![Reminder email](docs/screenshots/reminder-email.png) |

## Features

**Visitor**

- Home page with clinic information, reviews and a chatbot that answers common questions
- Register with email verification (6-digit code, valid for 10 minutes)
- Forgot password: reset with a code sent by email

**Patient**

- Book an appointment: choose a day and a free 30-minute time
- See, move or cancel own appointments
- See own treatments and bills
- Rate a finished visit (once)
- Profile with photo and colour theme

**Secretary**

- Dashboard, calendar and appointments list
- Book for any patient and add new patients by phone
- Change appointment status: booked, in clinic, done, cancelled
- Record payments
- See which patients were reminded

**Doctor**

- Everything the secretary can do
- Patient files with an interactive dental chart and treatment history
- Income report by day, month and year
- Working hours for each day of the week
- Create, edit and delete secretary accounts
- Write the chatbot questions and answers
- Approve or hide patient reviews

**Booking rules (checked on the server)**

- No bookings in the past, on closed days or outside working hours
- Times on a 30-minute step only
- No double booking: a taken time is refused

## Built with

| Part | Tools |
| --- | --- |
| Front end | React 18, Vite, React Router, Bootstrap 5, lucide-react |
| Back end | Node.js, Express, JWT (login tokens), bcrypt (password hashing), Nodemailer (Gmail) |
| Database | MySQL (8 tables) |

## Project structure

```
dental-clinic/
├── backend/     Node.js + Express REST API
│   └── src/
│       ├── routes/       one file per feature (auth, appointments, patients, treatments, ...)
│       ├── middleware/   requireLogin: checks the token and the role
│       ├── mailer.js     verification, reset and reminder emails
│       └── server.js
├── database/    schema.sql (tables) + seed.sql (sample data)
└── frontend/    React website
    └── src/
        ├── pages/        Public, Patient, Staff, Doctor
        ├── components/   layouts, dental chart, chatbot
        ├── api.js        sends requests to the server with the token
        └── store.jsx     shared app data
```

## How to run it on your computer

You need **Node.js** and **MySQL** (with MySQL Workbench).

**1. Database**

In MySQL Workbench, run `database/schema.sql`, then `database/seed.sql`.

**2. Back end**

Copy `backend/.env.example` to `backend/.env` and fill in your own values:

| Setting | What it is |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Your MySQL connection |
| `PORT` | Port of the server |
| `CLIENT_URL` | Address of the website, allowed to call the server |
| `JWT_SECRET` | Any long random text, used to sign login tokens |
| `MAIL_USER`, `MAIL_PASS` | Gmail address and Gmail App Password for sending emails (optional: without them, codes are printed in the terminal) |

Then:

```
cd backend
npm install
npm run dev
```

**3. Front end** (in a second terminal)

Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the server address. Then:

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

**Sample accounts** (from `seed.sql`, for local testing only): `doctor@clinic.com`, `secretary@clinic.com` and `sara@gmail.com`, all with the password `123456`. Change these passwords before putting the system online.

## Security

- Passwords are stored as bcrypt hashes, never as plain text
- Every protected request is checked on the server for login and role
- Patients can only see their own appointments, treatments and notes
- All database queries use parameters (no SQL injection)
- Secret settings live in `.env`, which is never uploaded

