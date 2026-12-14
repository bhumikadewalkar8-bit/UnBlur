# UNBLUR AI — Turn Vague Ideas Into Clear Project Plans

**Stop guessing. Start building with clarity.**

UNBLUR AI is an AI-powered project requirement analysis platform that transforms vague, incomplete project descriptions into structured, actionable project briefs.

Whether you're a student, developer, freelancer, or someone working with clients, UNBLUR helps you understand exactly what needs to be built before development begins.

Instead of jumping straight into coding with unclear requirements, UNBLUR identifies what's known, what's missing, and what needs clarification.

---

## The Problem

Many software projects begin with incomplete or ambiguous requirements.

A client might describe an idea in a few sentences, leaving developers to guess:

- What exactly needs to be built?
- Which features are essential?
- What technical decisions are still pending?
- What could cause scope creep?
- What questions should be clarified before development?

Misunderstandings at this stage can lead to wasted time, unexpected costs, and incorrect implementations.

## Our Solution

UNBLUR AI analyzes natural-language project descriptions and converts them into structured project briefs.

It uses AI to identify confirmed requirements, detect ambiguity, highlight missing decisions, assess scope risks, and generate relevant clarification questions.

**The goal is simple: bring clarity to a project before development begins.**

---

## Key Features

### 1. AI-Powered Requirement Analysis
Convert unstructured project ideas into organized and actionable project briefs.

### 2. Evidence-Backed Analysis
Identify confirmed requirements based on the original project description rather than treating assumptions as facts.

### 3. Ambiguity & Scope Radar
Detect vague statements, incomplete requirements, potential scope creep, and areas that need further clarification.

### 4. Missing Decisions Detection
Identify decisions that haven't been finalized, including technical choices, integrations, budget, and timelines.

### 5. Interactive Clarification
Generate relevant questions that help users clarify their project requirements.

### 6. Deliverables Checklist
Break the project into actionable deliverables with a checklist to track completion.

### 7. AI Chat Assistant
Interact with the generated project brief, ask follow-up questions, and explore project requirements.

### 8. User Authentication
- User registration and login.
- Secure password hashing.
- JWT-based authentication using HTTP-only cookies.
- Password recovery and reset functionality.

### 9. Saved Project Briefs
Authenticated users can create, access, update, and manage their saved project briefs.

---

## How It Works

1. **Describe:** Enter your project idea in natural language.
2. **Analyze:** UNBLUR processes the description using Gemini AI.
3. **Understand:** Review confirmed requirements, ambiguities, missing decisions, and scope risks.
4. **Clarify:** Use AI-generated questions and interactive clarification to refine requirements.
5. **Organize:** Review and track project deliverables.
6. **Build:** Start development with a clearer understanding of the project.

---

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- REST APIs

### Database
- MongoDB Atlas
- Mongoose

### AI Integration
- Google Gemini API
- Structured AI responses
- Multiple model fallback configuration

### Authentication & Security
- JSON Web Tokens (JWT)
- bcrypt
- HTTP-only cookies
- CORS
- Cookie-based authentication

### Deployment
- Vercel — Frontend
- Render — Backend
- MongoDB Atlas — Database

---

## Project Architecture

```text
UNBLUR_AI/
│
├── backend/
│   ├── server.js
│   ├── src/
│   │   ├── app.js
│   │   ├── controllers/
│   │   ├── routes/
│   │   ├── models/
│   │   ├── middleware/
│   │   ├── services/
│   │   └── db/
│   └── package.json
│
└── Frontend/
    └── frontend/
        ├── src/
        │   ├── components/
        │   ├── pages/
        │   ├── services/
        │   └── api.js
        ├── package.json
        └── vite.config.js
```

---

## Getting Started

Follow these steps to run UNBLUR AI locally.

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or MongoDB connection
- Google Gemini API key
- Resend API key (for email functionality)

### 1. Clone the Repository

```bash
git clone https://github.com/Sanvi020/UNBLUR_AI.git

cd UNBLUR_AI
```

### 2. Set Up the Backend

```bash
cd backend

npm install
```

Create a `.env` file inside the `backend` directory:

```env
PORT=3000
MONGO_URI=your_mongodb_connection_string
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_jwt_secret
RESEND_API_KEY=your_resend_api_key
EMAIL_FROM=your_verified_sender_email
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

Start the backend:

```bash
npm run dev
```

The backend will run at:

```text
http://localhost:3000
```

### 3. Set Up the Frontend

Open another terminal:

```bash
cd Frontend/frontend

npm install
```

Create a `.env` file inside `Frontend/frontend`:

```env
VITE_API_BASE_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

The application will be available at:

```text
http://localhost:5173
```

---

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `MONGO_URI` | MongoDB connection string |
| `GEMINI_API_KEY` | Google Gemini API key |
| `JWT_SECRET` | Secret used for JWT authentication |
| `RESEND_API_KEY` | Resend API key for email functionality |
| `EMAIL_FROM` | Verified sender email |
| `FRONTEND_URL` | Frontend origin allowed by backend CORS |
| `NODE_ENV` | Application environment |
| `VITE_API_BASE_URL` | Backend API URL used by frontend |

**Important:** Never commit `.env` files, API keys, database credentials, or JWT secrets to GitHub.

---

## Future Enhancements

- Export project briefs into downloadable PDF documents.
- More advanced project estimation and timeline generation.
- Team collaboration and shared project briefs.
- Enhanced requirement dependency mapping.
- Additional AI model providers for improved availability.
- Project planning and progress tracking integrations.

---

## Why UNBLUR?

Most project tools help teams manage work after development begins.

UNBLUR focuses on something that happens earlier: understanding the work itself.

By identifying ambiguity, surfacing missing decisions, and turning vague ideas into structured requirements, UNBLUR helps reduce misunderstandings before they become development problems.

**Because a project should be clear before it is built.**

---

## Live Demo

**Try UNBLUR AI:** https://unblurai.vercel.app

**GitHub Repository:** https://github.com/Sanvi020/UNBLUR_AI

---

## Built With

Developed as an AI-powered solution to make software project planning clearer, smarter, and more structured.

**UNBLUR AI — From vague ideas to clear execution.**
