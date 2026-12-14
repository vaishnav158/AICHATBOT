
import { createRemoteJWKSet, jwtVerify } from 'jose'

const GOOGLE_KEYS = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
)

const MAX_HISTORY = 20
const MAX_USER_CHARS = 4000
const MAX_REPLY_CHARS = 8000

function send(res, status, data) {
  return res.status(status).json(data)
}

// Firebase authentication verification
async function verifyUser(token, projectId) {
  if (!token || !projectId) return null

  try {
    const { payload } = await jwtVerify(token, GOOGLE_KEYS, {
      algorithms: ['RS256'],
      audience: projectId,
      issuer: `https://securetoken.google.com/${projectId}`,
    })

    return payload.sub ? payload : null

  } catch (error) {
    console.error('Firebase verification error:', error.message)
    return null
  }
}

// Validate messages
function cleanMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return null
  }

  const recent = messages.slice(-MAX_HISTORY)
  const cleaned = []

  for (const message of recent) {
    if (!message || !['user', 'assistant'].includes(message.role)) {
      return null
    }

    if (
      typeof message.content !== 'string' ||
      !message.content.trim()
    ) {
      return null
    }

    if (
      message.role === 'user' &&
      message.content.length > MAX_USER_CHARS
    ) {
      return null
    }

    cleaned.push({
      role: message.role,
      content: message.content.slice(0, MAX_REPLY_CHARS),
    })
  }

  if (cleaned.at(-1).role !== 'user') {
    return null
  }

  return cleaned
}

// Vercel serverless function
export default async function handler(req, res) {

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return send(res, 405, {
      error: 'Method not allowed.'
    })
  }

  const apiKey = process.env.GROQ_API_KEY
  const projectId =
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID

  if (!apiKey || !projectId) {
    console.error('Missing backend environment variables')

    return send(res, 500, {
      error: 'Server configuration is incomplete.'
    })
  }

  // Verify Firebase ID token
  const authHeader = req.headers.authorization || ''

  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null

  const user = await verifyUser(token, projectId)

  if (!user) {
    return send(res, 401, {
      error: 'Authentication failed. Please log in again.'
    })
  }

  // Validate request
  const messages = cleanMessages(req.body?.messages)

  if (!messages) {
    return send(res, 400, {
      error: 'Invalid or too long message.'
    })
  }

  const model =
    process.env.GROQ_MODEL || 'openai/gpt-oss-120b'

  try {
    const groqResponse = await fetch(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        method: 'POST',

        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },

        body: JSON.stringify({
          model,

          messages: [
            {
              role: 'system',
              content:
                'You are a helpful and friendly AI assistant. Provide accurate, clear and concise answers. Use Markdown formatting when appropriate.'
            },
            ...messages
          ],

          max_completion_tokens: 2048
        })
      }
    )

    // Handle Groq API errors
    if (!groqResponse.ok) {
      const errorText = await groqResponse.text()

      console.error('Groq API error:', {
        status: groqResponse.status,
        response: errorText
      })

      if (groqResponse.status === 429) {
        return send(res, 429, {
          error: 'Rate limit exceeded. Please try again later.'
        })
      }

      if (groqResponse.status === 401) {
        return send(res, 502, {
          error: 'Groq API key is invalid.'
        })
      }

      return send(res, 502, {
        error: 'Groq service error. Check server logs.'
      })
    }

    // Parse AI response
    const data = await groqResponse.json()

    const answer = data.choices?.[0]?.message?.content

    if (typeof answer !== 'string' || !answer.trim()) {
      console.error('Empty Groq response:', data)

      return send(res, 502, {
        error: 'AI returned an empty response.'
      })
    }

    // Successful response
    return send(res, 200, {
      reply: answer
    })

  } catch (error) {
    console.error('Chat API error:', error)

    return send(res, 502, {
      error: 'Could not connect to the AI service.'
    })
  }
}
