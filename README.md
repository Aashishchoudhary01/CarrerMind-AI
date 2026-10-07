# CareerMind AI

AI-powered career prep platform. Upload your resume for an instant score and top fixes, then practice voice-based mock interviews with timed answers and detailed performance reports.

## Features

- **Resume Analyzer**: upload a PDF or DOCX and get an overall score, nine category scores, and your top fixes
- **AI Mock Interviews**: role-based questions are spoken aloud, answers are timed, and speech-to-text captures your replies
- **Performance Reports**: scored feedback after every interview, with a history page and PDF export
- **Credits and Payments**: new accounts start with 1000 free credits (each interview uses 50), and more can be bought through Razorpay
- **Authentication**: Google sign-in with Firebase and cookie-based sessions

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Redux Toolkit, React Router, Recharts |
| Backend | Node.js, Express, MongoDB (Mongoose) |
| AI | Google Gemini |
| Payments | Razorpay |
| Auth | Firebase Auth, JWT |

## Getting Started

### 1. Server

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=8000
MONGO_DB_URL=
JWT_SECRET=
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=
GEMINI_MODEL=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

```bash
npm run dev
```

### 2. Client

```bash
cd client
npm install
```

Create `client/.env`:

```env
VITE_SERVER_URL=http://localhost:8000
VITE_RAZORPAY_KEY_ID=
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

```bash
npm run dev
```

Razorpay shows a "Test Mode" banner when test keys are used. Use live keys in production.

## Project Structure

```
client/   React app (pages, components, Redux store)
server/   Express API (controllers, models, routes, services)
```