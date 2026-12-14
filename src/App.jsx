import { useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth, isConfigured } from './firebase.js'
import AuthForm from './components/AuthForm.jsx'
import Chat from './components/Chat.jsx'

export default function App() {
  // undefined = still checking, null = logged out, object = logged in
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    if (!isConfigured) return
    return onAuthStateChanged(auth, setUser)
  }, [])

  if (!isConfigured) {
    return (
      <main className="center">
        <div className="card">
          <h1>Setup needed</h1>
          <p>Add the Firebase environment variables listed in <code>.env.example</code>, then restart or redeploy.</p>
        </div>
      </main>
    )
  }

  if (user === undefined) return <main className="center">Loading…</main>

  // The chat is only rendered for authenticated users.
  return user ? <Chat key={user.uid} user={user} /> : <AuthForm />
}
