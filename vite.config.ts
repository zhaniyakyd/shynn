import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'

/**
 * Dev only: serve Vercel-style functions from api/*.ts on the Vite dev server,
 * so My City works with `npm run dev`. In production Vercel runs api/ itself.
 */
function devApi(routes: string[]): Plugin {
  return {
    name: 'shyn-dev-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        const route = routes.find((r) => path === `/api/${r}`)
        if (!route) return next()
        try {
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const method = req.method ?? 'GET'
          const request = new Request(`http://localhost${req.url}`, {
            method,
            headers,
            body: method === 'GET' || method === 'HEAD' ? undefined : Buffer.concat(chunks),
          })
          const mod = (await server.ssrLoadModule(`/api/${route}.ts`)) as Record<string, (r: Request) => Promise<Response>>
          const handler = mod[method]
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const out = await handler(request)
          res.statusCode = out.status
          out.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await out.arrayBuffer()))
        } catch (e) {
          server.config.logger.error(String(e))
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'dev_api_error' }))
        }
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), devApi(['city'])],
})
