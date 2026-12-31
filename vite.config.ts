import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { bakeName, filing, readVerdict } from './src/dance/solve-verdict.ts'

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

// Dev only: Keep or Toss on a solve in #review2 (2026-12-26). Keep replaces that couple's bake in the working
// tree, so every floor draws it at once; git has the one before. Both leave an example. JSON only: a
// page from elsewhere can't send that without asking first, and the server doesn't say yes.
const fileVerdicts = (): Plugin => ({
  name: 'file-solve-verdicts',
  apply: 'serve',
  configureServer(server) {
    const bakes = join(server.config.root, 'src/dance/baked')
    const examples = join(server.config.root, 'scripts/whole-move/examples')
    const file = async (body: string) => {
      const v = readVerdict(JSON.parse(body))
      if (typeof v === 'string') throw new Error(v)
      const existing: unknown = JSON.parse(await readFile(join(bakes, bakeName(v)), 'utf8'))
      const files = filing(v, existing, new Date().toISOString().slice(0, 23).replace(/[:.]/g, ''))
      if (typeof files === 'string') throw new Error(files)
      await mkdir(examples, { recursive: true })
      // The example first: if the bake then fails to write, nothing he decided is lost.
      await writeFile(join(examples, files.example.name), JSON.stringify(files.example.body, null, 1) + '\n')
      if (files.bake !== undefined) await writeFile(join(bakes, files.bake.name), JSON.stringify(files.bake.body, null, 1) + '\n')
    }
    server.middlewares.use('/__solve-verdict', (req, res) => {
      if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
      if (req.headers['content-type'] !== 'application/json') { res.statusCode = 415; res.end(); return }
      const chunks: Buffer[] = []
      let size = 0
      req.on('data', (c: Buffer) => { size += c.length; if (size <= 2_000_000) chunks.push(c) })
      req.on('end', () => {
        const done = size > 2_000_000 ? Promise.reject(new Error('too large')) : file(Buffer.concat(chunks).toString('utf8'))
        done.then(() => { res.end('filed') }, (e: unknown) => { res.statusCode = 400; res.end(String(e)) })
      })
    })
  },
})

// Dev only: `/api/ask-ryan`, which Vercel runs once it's deployed (2026-12-30). The counts are in memory, so they begin again with
// the server. The answers are pretend, and nothing's spent, unless ASK_RYAN_API_KEY is in .env.local.
const askingRyan = (): Plugin => ({
  name: 'ask-ryan',
  apply: 'serve',
  configureServer(server) {
    const key = loadEnv(server.config.mode, server.config.root, '').ASK_RYAN_API_KEY
    type Behind = NonNullable<Parameters<(typeof import('./api/_ask/ask'))['ask']>[1]>
    let store: Behind['store'] | null = null
    const answer = async (req: Request): Promise<Response> => {
      const { ask } = (await server.ssrLoadModule('/api/_ask/ask.ts')) as typeof import('./api/_ask/ask')
      const { claude, pretend } = (await server.ssrLoadModule('/api/_ask/model.ts')) as typeof import('./api/_ask/model')
      const { inMemory } = (await server.ssrLoadModule('/api/_ask/store.ts')) as typeof import('./api/_ask/store')
      store ??= inMemory()
      return ask(req, { store, model: key ? claude(key) : pretend, secret: 'dev', now: () => new Date() })
    }
    server.middlewares.use('/api/ask-ryan', (req, res) => {
      const chunks: Buffer[] = []
      let size = 0
      req.on('data', (c: Buffer) => { size += c.length; if (size <= 20_000) chunks.push(c) })
      req.on('end', () => {
        const headers = Object.entries(req.headers).flatMap(([k, v]): [string, string][] => (typeof v === 'string' ? [[k, v]] : []))
        const body = req.method === 'POST' ? { body: Buffer.concat(chunks) } : {}
        answer(new Request('http://localhost/api/ask-ryan', { method: req.method ?? 'GET', headers, ...body }))
          .then(async (said) => { res.statusCode = said.status; res.setHeader('content-type', 'application/json'); res.end(await said.text()) })
          .catch((e: unknown) => { res.statusCode = 500; res.end(String(e)) })
      })
    })
  },
})

// https://vite.dev/config/
// `.ts.net`: the phone reaches the dev server through Tailscale Serve
// (`tailscale serve --bg http://localhost:5173`), whose real certificate is the secure origin the
// voice test's microphone needs. Vite blocks host names it doesn't know; this allows the tailnet's.
export default defineConfig(({ mode }) => {
  // The chat's own function runs only on Vercel. With VITE_NPC_CHAT_URL set, the dev server passes the page's questions on to that
  // deployment, as from one of its own pages: it answers no others (ADR-0082).
  const chat = loadEnv(mode, import.meta.dirname, '').VITE_NPC_CHAT_URL
  return {
  plugins: [
    react(),
    fileVerdicts(),
    askingRyan(),
    saveToDownloads([
      { path: '/__voice-results', format: 'voice-test', prefix: 'voice-test' },
      { path: '/__beat-test', format: 'beat-test', prefix: 'beat-test' },
      { path: '/__calls', format: 'square-calls', prefix: 'square-calls' },
      { path: '/__pose-bundle', format: 'townage-pose-events', prefix: 'townage-pose' },
      { path: '/__judge', format: 'townage-judge', prefix: 'townage-judge' },
      { path: '/__timing', format: 'townage-timing', prefix: 'townage-timing' },
    ]),
  ],
  server: {
    allowedHosts: ['.ts.net'],
    ...(chat ? { proxy: { '/api/npc-chat': { target: chat, changeOrigin: true, headers: { origin: new URL(chat).origin } } } } : {}),
  },
  }
})
