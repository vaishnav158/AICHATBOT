import { useEffect, useRef, useState } from 'react'
import { signOut } from 'firebase/auth'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { auth } from '../firebase.js'

const SUGGESTIONS = ['Explain REST APIs simply', 'Give me 3 project ideas', 'Write a Python function to reverse a string']

export default function Chat({ user }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send(text) {
    const content = text.trim()
    if (!content || loading) return

    const history = [...messages, { role: 'user', content }]
    setMessages(history)
    setInput('')
    setError('')
    setLoading(true)

    try {
      // The token proves to our backend that this user is logged in.
      const token = await user.getIdToken()
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: history.slice(-20) }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data.reply) throw new Error(data.error || 'Request failed. Try again.')
      setMessages([...history, { role: 'assistant', content: data.reply }])
    } catch (err) {
      // Put the question back in the box so it can be resent.
      setMessages(messages)
      setInput(content)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      send(input)
    }
  }

  return (
    <div className="chat">
      <header>
        <div>
          <strong>AI Chatbot</strong>
          <span className="muted email">{user.email}</span>
        </div>
        <div className="actions">
          <button className="secondary" onClick={() => setMessages([])} disabled={loading || !messages.length}>
            New chat
          </button>
          <button className="secondary" onClick={() => signOut(auth)}>Log out</button>
        </div>
      </header>

      <main className="messages" aria-live="polite">
        {messages.length === 0 && (
          <div className="empty">
            <h2>What can I help with?</h2>
            {SUGGESTIONS.map((s) => (
              <button key={s} className="secondary" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>
            {m.role === 'assistant' ? <Markdown remarkPlugins={[remarkGfm]}>{m.content}</Markdown> : m.content}
          </div>
        ))}
        {loading && <div className="bubble assistant muted">Thinking…</div>}
        <div ref={bottomRef} />
      </main>

      <footer>
        {error && <p className="error" role="alert">{error}</p>}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(input)
          }}
        >
          <textarea
            aria-label="Your question"
            placeholder="Ask anything…"
            rows={2}
            maxLength={4000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" disabled={loading || !input.trim()}>Send</button>
        </form>
      </footer>
    </div>
  )
}
