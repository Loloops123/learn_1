import express, { NextFunction, Request, Response } from 'express'
import { getUserAsync, type User } from '../services/userService.js'
import { AppError, toSafeError } from '../utils/errors.js'

type AppErrorCode = "INVALID_ID" | "NOT_FOUND" | "INVALID_QUERY" | "TIMEOUT" | "UNEXPECTED";
type UsersQuery = { ids?: string | string[] };
type UsersResponse = {
  users: User[];
  errors: Array<{
    id: number;
    code: "INVALID_ID" | "NOT_FOUND" | "TIMEOUT";
    message: string;
    meta?: Record<string, unknown>;
  }>;
};

export function createApp() {
  const app = express()
  
  app.use(express.json())
  
  app.get("/health", (_req: Request, res: Response) => {
    res.json({
      ok: true
    })
  })
  
  app.get(
    '/users',
    async (
      req: Request<{}, UsersResponse, never, UsersQuery>,
      res: Response<UsersResponse>,
      next: NextFunction
    ) => {
    try {
      const raw = req.query.ids;
     
     if (!raw) {
       throw new AppError("INVALID_QUERY", 'Query param "ids" is required')
     }
      
      const chunks = (Array.isArray(raw) ? raw : [raw])
        .flatMap(part => part.split(","))
        .map(s => s.trim())
        .filter(Boolean);
      
      const ids = chunks.map(s => Number(s));
      const uniqueIds = [...new Set(ids)];
      const MAX_IDS = 100;
      
      if (uniqueIds.length > MAX_IDS) {
        throw new AppError("INVALID_QUERY", `Too many ids (max ${MAX_IDS})`);
      }
      
      const results = await Promise.allSettled(uniqueIds.map(id => getUserAsync(id)))
      
      const users: UsersResponse["users"] = []
      const errors: UsersResponse["errors"] = []
      
      results.forEach((r, idx) => {
        const id = uniqueIds[idx]
        
        if (r.status === 'fulfilled') {
          users.push(r.value)
        } else {
          const se = toSafeError(r.reason)
          const code = (se.code as "INVALID_ID" | "NOT_FOUND" | "TIMEOUT") ?? "INVALID_ID";
          
          errors.push({
            id,
            code,
            message: se.message,
            meta: se.meta
          })
        }
      })
      
      res.json({
        users,
        errors
      })
    } catch(e) {
      return next(e)
    }
  })
  
  app.get(
    "/users/:id",
    async (
      req: Request<{ id: string }, { user: User }>,
      res: Response<{ user: User }>,
      next: NextFunction
    ) => {
    try {
      const id = Number(req.params.id)
      const user = await getUserAsync(id)
      
      return res.json({ user })
    } catch(e) {
      return next(e)
    }
  })
  
  if (process.env.ENABLE_TEST_HOOKS === "1") {
    app.get("/__test__/crash", (_req: Request, _res: Response) => {
      throw new Error("Forced crash for UNEXPECTED test");
    });
  }
  
  app.use((_req, res) => {
    res.status(404).json(
      { code: "NOT_FOUND", message: "Route not found" }
    );
  });
  
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    type MappedCode = Exclude<AppErrorCode, "UNEXPECTED">;
    
    const se = toSafeError(err)
    const codeToStatus: Record<MappedCode, number> = {
      INVALID_ID: 400,
      NOT_FOUND: 404,
      INVALID_QUERY: 400,
      TIMEOUT: 504,
    } as const;
    
    const code = (se.code ?? "UNEXPECTED") as AppErrorCode;
    const status = code === "UNEXPECTED" ? 500 : codeToStatus[code];
    
    const payload = status === 500
      ?
      {
        code: "UNEXPECTED",
        message: se.message
      }
      :
      {
        code: se.code,
        message: se.message,
        meta: se.meta
      }
      
    return res.status(status).json(payload);
  })
  
  return app;
}