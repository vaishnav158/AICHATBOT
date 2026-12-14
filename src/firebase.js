import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}

// False when any variable is missing, so the app can show a setup message
export const isConfigured = Object.values(firebaseConfig).every(Boolean)

const app = isConfigured ? initializeApp(firebaseConfig) : null

export const auth = app ? getAuth(app) : null

export default app
