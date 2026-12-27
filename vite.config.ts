import { mkdir, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

// Dev only: a phone on the tailnet POSTs a file here, and it lands in ~/Downloads on the dev machine.
// The voice test (#voice-test) sends its results, and #review2 its keyframe bundle (phone posing,
// 2026-12-26). Each route accepts one `format`; the file name is made here, never taken from the request.
const saveToDownloads = (routes: readonly { path: string; format: string; prefix: string }[]): Plugin => ({
  name: 'save-to-downloads',
  apply: 'serve',
  configureServer(server) {
    for (const route of routes) {
      server.middlewares.use(route.path, (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
        const chunks: Buffer[] = []
        let size = 0
        req.on('data', (c: Buffer) => { size += c.length; if (size <= 5_000_000) chunks.push(c) })
        req.on('end', () => {
          void (async () => {
            try {
              if (size > 5_000_000) throw new Error('too large')
              const body = Buffer.concat(chunks).toString('utf8')
              if ((JSON.parse(body) as { format?: unknown }).format !== route.format) throw new Error(`not ${route.format}`)
              const dir = join(homedir(), 'Downloads')
              await mkdir(dir, { recursive: true })
              const path = join(dir, `${route.prefix}-${new Date().toISOString().slice(0, 19).replace(/:/g, '')}.json`)
              await writeFile(path, body)
              res.setHeader('content-type', 'application/json')
              res.end(JSON.stringify({ path }))
            } catch (e) {
              res.statusCode = 400
              res.end(String(e))
            }
          })()
        })
      })
    }
  },
})

// https://vite.dev/config/
// `.ts.net`: the phone reaches the dev server through Tailscale Serve
// (`tailscale serve --bg http://localhost:5173`), whose real certificate is the secure origin the
// voice test's microphone needs. Vite blocks host names it doesn't know; this allows the tailnet's.
export default defineConfig({
  plugins: [
    react(),
    saveToDownloads([
      { path: '/__voice-results', format: 'voice-test', prefix: 'voice-test' },
      { path: '/__pose-bundle', format: 'townage-pose-events', prefix: 'townage-pose' },
    ]),
  ],
  server: { allowedHosts: ['.ts.net'] },
})
