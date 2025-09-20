import http, { IncomingMessage, ServerResponse } from 'node:http'
import { getUserAsync } from '../services/userService.js'
import { toSafeError } from '../utils/errors.js'

function sendJson(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status
  res.setHeader("Content-Type", "application/json; charset=utf-8")
  res.end(JSON.stringify(body))
}

function errorToHttp(err: {
  code?: string
  message: string
  meta?: unknown
}) {
  switch (err.code) {
    case "INVALID_ID":
      return { status: 400, payload: { code: err.code, message: err.message, meta: err.meta } };
    case "NOT_FOUND":
      return { status: 404, payload: { code: err.code, message: err.message, meta: err.meta } };
    case "TIMEOUT":
      return { status: 504, payload: { code: err.code, message: err.message, meta: err.meta } };
    default:
      return { status: 500, payload: { code: "UNEXPECTED", message: err.message } };
  }
}

type Handler = (
  req: IncomingMessage,
  res: ServerResponse,
  m: RegExpExecArray
) => Promise<void>

const routes: Array<{
  method: "GET"
  pattern: RegExp
  handler: Handler
}> = [
  {
    method: "GET",
    pattern: /^\/health$/,
    handler: async (_req, res) => {
      sendJson(res, 200, { ok: true })
    }
  },
  {
    method: "GET",
    pattern: /^\/users\/([^/]+)$/,
    handler: async (_req, res, match) => {
      const raw = match[1];
      const id = Number(raw)
      const user = await getUserAsync(id)
      
      sendJson(res, 200, { user })
    }
  }
]

export function createHttpServer() {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url!, `http://${req.headers.host}`)
    const { method } = req
    
    for (const r of routes) {
      const m = r.method === method && r.pattern.exec(url.pathname)
      
      if (m) {
        try {
          await r.handler(req, res, m)
        } catch (e) {
          const err = toSafeError(e)
          const { status, payload } = errorToHttp(err)
          
          sendJson(res, status, payload)
        }
        
        return
      }
    }
    
    sendJson(res, 404, {
      code: "NOT_FOUND",
      message: "Route not found"
    })
  })
}

export function startServer(port: number, host: string) {
  const server = createHttpServer()
  
  return new Promise<{
    server: http.Server
    port: number
    host: string
  }>((resolve) => {
    server.listen(
      port,
      host,
      () => resolve({ server, port, host })
    )
  })
}