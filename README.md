# AI Chatbot Web App

A chatbot that only signed-in users can use. Built with React (Vite), Firebase Authentication, the Groq API and Vercel.

**Live demo:** _add your Vercel URL here_

## Features
- Sign up, log in and log out with email and password
- Chat is available only to authenticated users, checked in both the UI and the backend
- AI replies from Groq, with Markdown formatting
- Groq API key stays on the server
- Responsive layout with light and dark mode

## How it works
```
Browser (React) --ID token + messages--> /api/chat (Vercel function) --API key--> Groq
       |                                      |
   Firebase Auth                   verifies the Firebase token
```

## Project structure
```
api/chat.js              Backend route: verifies the user, calls Groq
src/App.jsx              Shows login or chat based on auth state
src/components/          AuthForm.jsx, Chat.jsx
src/firebase.js          Firebase setup
src/styles.css           Styling
```

## Setup

### 1. Firebase
1. Go to https://console.firebase.google.com and create a project.
2. Build > Authentication > Get started > enable **Email/Password**.
3. Project settings > Your apps > add a **Web app** and copy the config values.

### 2. Groq
Create an API key at https://console.groq.com/keys.

### 3. Run locally
Needs Node.js 22.12 or newer.
```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```
Open http://localhost:5173.

### 4. Push to GitHub
Create an empty repository on GitHub, then:
```bash
git init
git add .
git status                   # .env.local must NOT be listed
git commit -m "AI chatbot with Firebase auth and Groq"
git branch -M main
git remote add origin https://github.com/<username>/<repo>.git
git push -u origin main
```

### 5. Deploy on Vercel
1. https://vercel.com > Add New > Project > import the repository (framework: Vite).
2. Add these environment variables before deploying: `GROQ_API_KEY`, `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
3. Deploy. If you change variables later, redeploy.
4. In Firebase: Authentication > Settings > Authorized domains > add your `*.vercel.app` domain.
