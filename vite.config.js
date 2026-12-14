
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

function localApi() {
  return {
    name: 'local-api',

    configureServer(server) {
      server.middlewares.use('/api/chat', async (req, res) => {
        try {
          if (req.method !== 'POST') {
            res.statusCode = 405
            res.setHeader('Allow', 'POST')
            res.end(JSON.stringify({
              error: 'Method not allowed.'
            }))
            return
          }

          // Read request body
          const chunks = []

          for await (const chunk of req) {
            chunks.push(chunk)
          }

          const rawBody = Buffer.concat(chunks).toString('utf8')

          try {
            req.body = rawBody ? JSON.parse(rawBody) : {}
          } catch {
            res.statusCode = 400
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              error: 'Invalid JSON request.'
            }))
            return
          }

          // Load the Vercel-compatible API handler
          const { default: handler } =
            await server.ssrLoadModule('/api/chat.js')

          // Provide Vercel-style response methods
          res.status = (code) => {
            res.statusCode = code
            return res
          }

          res.json = (data) => {
            if (!res.writableEnded) {
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify(data))
            }
            return res
          }

          await handler(req, res)

        } catch (error) {
          console.error('Local API error:', error)

          if (!res.writableEnded) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({
              error: 'Local API error. Check terminal.'
            }))
          }
        }
      })
    }
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Backend environment variables
  Object.assign(process.env, env)

  return {
    plugins: [
      react(),
      localApi()
    ]
  }
})
