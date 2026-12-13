import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type z } from 'zod';
import { ChainRevert } from '../chain/types.ts';
import { AppError, forbidden, unauthorized } from '../lib/errors.ts';
import type { Logger } from '../lib/logger.ts';
import type { AuthService, AuthUser, Role } from '../services/auth.ts';

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export const clientIp = (req: Request) => req.ip ?? req.socket.remoteAddress ?? 'unknown';

/** Parse with zod; failures become 400s with field-level details. */
export function parse<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  return schema.parse(value);
}

/** Wrap async handlers so rejections reach the error handler. */
export const h =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export function requireAuth(auth: AuthService, cookieName: string): RequestHandler {
  return h(async (req, _res, next) => {
    const header = req.get('authorization');
    const token = header?.startsWith('Bearer ') ? header.slice(7) : (req.cookies?.[cookieName] as string | undefined);
    if (!token) throw unauthorized();
    req.user = await auth.authenticate(token);
    next();
  });
}

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(unauthorized());
    if (!roles.includes(req.user.role)) return next(forbidden());
    next();
  };

/**
 * CSRF defence in depth on top of SameSite=Strict cookies: state-changing
 * requests must come from an allowed Origin (or carry no Origin, e.g. curl with a bearer token).
 */
export function originGuard(allowed: string[]): RequestHandler {
  return (req, _res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    const origin = req.get('origin');
    if (origin && !allowed.includes(origin)) return next(new AppError(403, 'bad_origin', 'Cross-origin request refused'));
    next();
  };
}

export function errorHandler(log: Logger) {
  return (err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    if (err instanceof ZodError) {
      res.status(400).json({ error: { code: 'validation_failed', message: 'Some fields are invalid', details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } });
      return;
    }
    if (err instanceof ChainRevert) {
      const status = err.reason === 'PaperLocked' ? 423 : 409;
      res.status(status).json({ error: { code: `chain_${err.reason}`, message: err.message, details: err.data } });
      return;
    }
    if (err instanceof AppError) {
      res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details } });
      return;
    }
    if (err && typeof err === 'object' && 'type' in err && (err as { type: string }).type === 'entity.parse.failed') {
      res.status(400).json({ error: { code: 'bad_json', message: 'Request body is not valid JSON' } });
      return;
    }
    log.error({ err, path: req.path }, 'unhandled error');
    res.status(500).json({ error: { code: 'internal', message: 'Something went wrong. The incident was logged' } });
  };
}
