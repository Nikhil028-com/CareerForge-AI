# CareerForge AI — Intelligent Interview Strategy & Resume Tailoring Platform

CareerForge AI is a full-stack web application that analyzes a candidate's resume (PDF) or self-description against a target job description to generate a personalized interview preparation strategy, match score, skill-gap breakdown, day-by-day study roadmap, and an ATS-friendly tailored resume PDF.

---

## ✨ Key Features

- **AI-Powered Profile & Job Alignment**: Calculates an instant **Match Score (0–100%)** comparing the candidate's background with the target role requirements.
- **Structured Interview Question Bank**:
  - **Technical Questions**: Role-specific technical questions paired with the *Interviewer's Intention* and a comprehensive *Model Answer*.
  - **Behavioral Questions**: Scenario-based behavioral questions structured for high-impact responses.
- **Skill Gap Analysis**: Identifies missing or underrepresented skills and classifies them by severity (`High`, `Medium`, `Low`).
- **Actionable Day-by-Day Roadmap**: Generates a structured multi-day preparation schedule with daily focus areas and concrete study tasks.
- **PDF Resume Parsing & Tailored PDF Export**:
  - Extracts text from uploaded PDF resumes in memory using `multer` and `pdf-parse`.
  - Generates an ATS-friendly tailored resume customized for the target job description and exports it as a downloadable `.pdf` file.
- **Resilient AI Inference Pipeline**: Uses schema-enforced structured JSON output (`zod` + `zod-to-json-schema`) with automatic exponential backoff and multi-model fallback (`@google/genai`) to handle traffic spikes gracefully.
- **Secure JWT Authentication & Zero-Config Database Fallback**:
  - Cookie-based `HttpOnly` JWT authentication with password hashing (`bcryptjs`) and token blacklisting on logout.
  - Connects to **MongoDB Atlas** when `MONGO_URI` is provided, and seamlessly falls back to an **in-memory data store** for instant local testing without database setup.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 7, React Router 7, Axios, SCSS (Dart Sass) |
| **Backend** | Node.js, Express 5, Multer (In-Memory File Uploads), `pdf-parse` |
| **AI & Validation** | Google GenAI SDK (`@google/genai`), Zod, `zod-to-json-schema` |
| **Database & Auth** | MongoDB, Mongoose 9, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `cookie-parser` |

---

## 📂 Project Structure

```text
careerforge-ai/
├── Backend/
│   ├── server.js                         # Server entry point (binds to port 3000)
│   └── src/
│       ├── app.js                        # Express app, CORS, API routes & SPA static serving
│       ├── config/
│       │   └── database.js               # MongoDB connection & demo account seeding
│       ├── controllers/
│       │   ├── auth.controller.js        # Register, login, logout, and current-user handlers
│       │   └── interview.controller.js   # Resume extraction, AI report & PDF generation handlers
│       ├── middlewares/
│       │   ├── auth.middleware.js        # JWT cookie verification & token blacklist check
│       │   └── file.middleware.js        # Multer memory storage (5MB file limit)
│       ├── models/
│       │   ├── user.model.js             # User schema + in-memory fallback
│       │   ├── interviewReport.model.js  # Interview report schema + in-memory fallback
│       │   └── blacklist.model.js        # Token blacklist schema + in-memory fallback
│       ├── routes/
│       │   ├── auth.routes.js            # /api/auth/* endpoints
│       │   └── interview.routes.js       # /api/interview/* endpoints
│       └── services/
│           └── ai.service.js             # Gemini structured JSON generation, retry logic & PDF builder
├── Frontend/
│   ├── index.html
│   ├── vite.config.js                    # Vite config with /api dev proxy
│   └── src/
│       ├── App.jsx                       # Root provider composition
│       ├── app.routes.jsx                # Protected and public route definitions
│       └── features/
│           ├── auth/                     # Auth context, useAuth hook, Login & Register pages
│           └── interview/                # Interview context, useInterview hook, Home & Report dashboard
├── .env.example                          # Environment variable template
└── package.json                          # Unified root build & start scripts
```

---

## 🔌 REST API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new user account and set `HttpOnly` JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user with email & password |
| `GET` | `/api/auth/logout` | Public | Blacklist current JWT token and clear auth cookie |
| `GET` | `/api/auth/get-me` | Private | Fetch currently authenticated user's profile |

### Interview Strategy & Resume (`/api/interview`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/interview/` | Private | Upload resume (`multipart/form-data`) + job description to generate an AI interview report |
| `GET` | `/api/interview/` | Private | List all previously generated interview reports for the logged-in user |
| `GET` | `/api/interview/report/:interviewId` | Private | Fetch full details (questions, skill gaps, roadmap) of a specific report |
| `POST` | `/api/interview/resume/pdf/:interviewReportId` | Private | Generate and download a tailored ATS-friendly resume PDF |

---

## 🚀 Getting Started Locally

### 1. Prerequisites
- **Node.js** (v18+ recommended)
- A **Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)
- *(Optional)* A **MongoDB** URI (local or MongoDB Atlas)

### 2. Clone & Install
```bash
git clone https://github.com/<your-username>/careerforge-ai.git
cd careerforge-ai
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory (or copy `.env.example`):
```bash
cp .env.example .env
```
Add your configuration to `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET=your_super_secret_jwt_key
# Optional: Leave empty to use the built-in in-memory database
MONGO_URI=mongodb://localhost:27017/careerforge-ai
```

### 4. Run the Application
```bash
npm run dev
```
This builds the React frontend and starts the unified Express server at:
👉 **http://localhost:3000**

### Demo Credentials
A pre-configured demo account is available out of the box:
- **Email**: `demo@example.com`
- **Password**: `password123`

---

## 📄 Resume Highlights (For Your CV)

If you are listing this project on your resume, here are ready-to-use bullet points:

- **CareerForge AI | Full-Stack AI Interview Preparation Platform** *(React, Node.js, Express, MongoDB, Google GenAI SDK, Zod)*
  - Engineered a full-stack interview preparation platform that parses PDF resumes (`Multer`, `pdf-parse`) and evaluates candidate profiles against target job descriptions to generate match scores, skill-gap analyses, and multi-day study roadmaps.
  - Enforced deterministic, schema-validated AI responses using **Zod** and **JSON Schema** with automated exponential-backoff retries and multi-model fallback to eliminate malformed outputs and handle API rate limits.
  - Implemented stateless **JWT cookie-based authentication** (`HttpOnly`, `bcryptjs` hashing, token blacklisting on logout) and an automatic in-memory persistence fallback layer for zero-configuration local deployment.
