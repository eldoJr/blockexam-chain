import { SignJWT, jwtVerify } from 'jose';
import type { Config } from '../config.ts';
import { type Db, one, run, tx } from '../db/index.ts';
import { type Clock, iso } from '../lib/clock.ts';
import { DUMMY_PASSWORD_HASH, deriveKey, hashPassword, hmacCode, otpCode, safeEqualHex, uuid, verifyPassword } from '../lib/crypto.ts';
import { AppError, unauthorized } from '../lib/errors.ts';
import type { Logger } from '../lib/logger.ts';
import type { AlertService } from './alerts.ts';
import type { AuditService } from './audit.ts';

export const ROLES = ['admin', 'registrar', 'examiner', 'invigilator', 'auditor'] as const;
export type Role = (typeof ROLES)[number];

export interface UserRow {
  id: string;
  email: string;
  name: string;
  role: Role;
  password_hash: string;
  failed_logins: number;
  last_failed_at: string | null;
  locked_until: string | null;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  sessionId: string;
}

export const toUserDto = (u: Pick<UserRow, 'id' | 'email' | 'name' | 'role'>) => ({ id: u.id, email: u.email, name: u.name, role: u.role });

const ROLE_LABEL: Record<Role, string> = { admin: 'Administrator', registrar: 'Exam registrar', examiner: 'Examiner', invigilator: 'Invigilator', auditor: 'Auditor' };
export const roleLabel = (r: Role) => ROLE_LABEL[r];

const maskEmail = (email: string) => {
  const [user = '', domain = ''] = email.split('@');
  return `${user.slice(0, 2)}${'•'.repeat(Math.max(1, user.length - 2))}@${domain}`;
};

const INVALID = new AppError(401, 'invalid_credentials', 'Email or password is incorrect');

export class AuthService {
  readonly #db: Db;
  readonly #cfg: Config;
  readonly #clock: Clock;
  readonly #audit: AuditService;
  readonly #alerts: AlertService;
  readonly #log: Logger;
  readonly #jwtKey: Uint8Array;
  readonly #otpPepper: Buffer;

  constructor(db: Db, cfg: Config, clock: Clock, audit: AuditService, alerts: AlertService, log: Logger) {
    this.#db = db;
    this.#cfg = cfg;
    this.#clock = clock;
    this.#audit = audit;
    this.#alerts = alerts;
    this.#log = log;
    this.#jwtKey = new Uint8Array(cfg.jwtSecret);
    this.#otpPepper = deriveKey(cfg.masterKey, 'otp-pepper');
  }

  async createUser(u: { email: string; name: string; role: Role; password: string }) {
    const id = uuid();
    run(this.#db, 'INSERT INTO users (id, email, name, role, password_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)', id, u.email.toLowerCase(), u.name, u.role, await hashPassword(u.password), iso(this.#clock.now()));
    return id;
  }

  /** Step 1: password. On success a one-time code is issued; no session yet. */
  async login(email: string, password: string, ip: string) {
    const user = one<UserRow>(this.#db, 'SELECT * FROM users WHERE email = ?', email.toLowerCase());
    const now = this.#clock.now();

    if (user?.locked_until && new Date(user.locked_until) > now) {
      this.#audit.append({ category: 'auth', action: 'Sign-in blocked (account locked)', actor: user.email, target: 'Session', outcome: 'denied', meta: { ip } });
      throw new AppError(423, 'account_locked', `Account locked after repeated failures. Try again after ${new Date(user.locked_until).toISOString().slice(11, 16)} UTC`);
    }

    // Always run scrypt so response time does not reveal whether the email exists.
    const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_PASSWORD_HASH);
    if (!user || !ok) {
      this.#recordFailure(user, email, ip, 'Failed sign-in');
      throw INVALID;
    }

    const code = otpCode();
    const challengeId = uuid();
    const expiresAt = new Date(now.getTime() + this.#cfg.otp.ttlSeconds * 1000);
    tx(this.#db, () => {
      run(this.#db, 'UPDATE users SET failed_logins = 0, last_failed_at = NULL, locked_until = NULL WHERE id = ?', user.id);
      run(this.#db, 'UPDATE otp_challenges SET consumed_at = ? WHERE user_id = ? AND consumed_at IS NULL', iso(now), user.id);
      run(this.#db, 'INSERT INTO otp_challenges (id, user_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)', challengeId, user.id, hmacCode(code, this.#otpPepper), iso(expiresAt), iso(now));
    });
    this.#audit.append({ category: 'auth', action: 'Password verified, code sent', actor: user.email, target: 'Session', meta: { ip } });
    // Delivery: wire an email/SMS provider here. In demo mode the code is returned to the client.
    this.#log.info({ email: maskEmail(user.email) }, 'one-time code issued');

    return { challengeId, expiresAt: iso(expiresAt), emailHint: maskEmail(user.email), ...(this.#cfg.demoMode ? { devCode: code } : {}) };
  }

  /** Step 2: one-time code. Creates a server-side session and returns a signed token. */
  async verifyOtp(challengeId: string, code: string, ip: string, userAgent: string) {
    const now = this.#clock.now();
    const ch = one<{ id: string; user_id: string; code_hash: string; attempts: number; expires_at: string; consumed_at: string | null }>(this.#db, 'SELECT * FROM otp_challenges WHERE id = ?', challengeId);
    if (!ch || ch.consumed_at || new Date(ch.expires_at) <= now) throw new AppError(401, 'code_expired', 'This code has expired. Sign in again to get a new one');
    const user = one<UserRow>(this.#db, 'SELECT * FROM users WHERE id = ?', ch.user_id)!;

    if (!safeEqualHex(hmacCode(code, this.#otpPepper), ch.code_hash)) {
      const attempts = ch.attempts + 1;
      const exhausted = attempts >= this.#cfg.otp.maxAttempts;
      run(this.#db, 'UPDATE otp_challenges SET attempts = ?, consumed_at = ? WHERE id = ?', attempts, exhausted ? iso(now) : null, ch.id);
      this.#audit.append({ category: 'auth', action: 'Wrong one-time code', actor: user.email, target: 'Session', outcome: 'denied', meta: { ip, attempts } });
      if (exhausted) {
        this.#alerts.raise({ severity: 'high', title: 'Repeated wrong one-time codes', detail: `${this.#cfg.otp.maxAttempts} wrong codes for ${maskEmail(user.email)}. The code was invalidated.`, source: 'Auth service', dedupeKey: `otp:${user.id}` });
        throw new AppError(401, 'code_expired', 'Too many wrong codes. Sign in again to get a new one');
      }
      throw new AppError(401, 'invalid_code', `That code is not right. ${this.#cfg.otp.maxAttempts - attempts} attempts left`);
    }

    const sessionId = uuid();
    const expiresAt = new Date(now.getTime() + this.#cfg.session.ttlSeconds * 1000);
    tx(this.#db, () => {
      run(this.#db, 'UPDATE otp_challenges SET consumed_at = ? WHERE id = ?', iso(now), ch.id);
      run(this.#db, 'INSERT INTO sessions (id, user_id, ip, user_agent, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?)', sessionId, user.id, ip, userAgent.slice(0, 200), iso(now), iso(expiresAt));
    });
    const token = await new SignJWT({ role: user.role })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(user.id)
      .setJti(sessionId)
      .setIssuedAt(Math.floor(now.getTime() / 1000))
      .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
      .setIssuer('blockexam')
      .setAudience('blockexam-web')
      .sign(this.#jwtKey);
    this.#audit.append({ category: 'auth', action: 'Signed in with one-time code', actor: user.email, target: 'Session', meta: { ip } });
    return { token, expiresAt, user: toUserDto(user) };
  }

  /** Verify a token and its server-side session (so logout and revocation take effect immediately). */
  async authenticate(token: string): Promise<AuthUser> {
    let payload;
    try {
      ({ payload } = await jwtVerify(token, this.#jwtKey, { issuer: 'blockexam', audience: 'blockexam-web', algorithms: ['HS256'], currentDate: this.#clock.now() }));
    } catch {
      throw unauthorized('Your session has ended. Sign in again');
    }
    const row = one<UserRow & { session_id: string; revoked_at: string | null; s_expires: string }>(
      this.#db,
      'SELECT u.*, s.id session_id, s.revoked_at, s.expires_at s_expires FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ? AND u.id = ?',
      payload.jti ?? '',
      payload.sub ?? ''
    );
    if (!row || row.revoked_at || new Date(row.s_expires) <= this.#clock.now()) throw unauthorized('Your session has ended. Sign in again');
    return { id: row.id, email: row.email, name: row.name, role: row.role, sessionId: row.session_id };
  }

  logout(user: AuthUser) {
    run(this.#db, 'UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL', iso(this.#clock.now()), user.sessionId);
    this.#audit.append({ category: 'auth', action: 'Signed out', actor: user.email, target: 'Session' });
  }

  /** People with a live session, grouped by role. */
  activeByRole() {
    const now = iso(this.#clock.now());
    const rows = this.#db
      .prepare(
        `SELECT u.role, COUNT(DISTINCT CASE WHEN s.id IS NOT NULL THEN u.id END) online, COUNT(DISTINCT u.id) total
         FROM users u LEFT JOIN sessions s ON s.user_id = u.id AND s.revoked_at IS NULL AND s.expires_at > ?
         GROUP BY u.role`
      )
      .all(now) as { role: Role; online: number; total: number }[];
    return ROLES.map((role) => {
      const r = rows.find((x) => x.role === role);
      return { role, label: ROLE_LABEL[role], online: r?.online ?? 0, total: r?.total ?? 0 };
    });
  }

  #recordFailure(user: UserRow | undefined, email: string, ip: string, action: string) {
    this.#audit.append({ category: 'auth', action, actor: user ? user.email : 'unknown', target: 'Session', outcome: 'denied', meta: { ip, email: user ? undefined : maskEmail(email) } });
    if (!user) return;
    const now = this.#clock.now();
    const { maxFailures, windowMinutes, lockMinutes } = this.#cfg.lockout;
    const inWindow = user.last_failed_at && now.getTime() - new Date(user.last_failed_at).getTime() < windowMinutes * 60_000;
    const failures = (inWindow ? user.failed_logins : 0) + 1;
    const lock = failures >= maxFailures ? iso(new Date(now.getTime() + lockMinutes * 60_000)) : null;
    run(this.#db, 'UPDATE users SET failed_logins = ?, last_failed_at = ?, locked_until = ? WHERE id = ?', failures, iso(now), lock, user.id);
    if (lock) {
      this.#alerts.raise({
        severity: 'high',
        title: 'Repeated failed sign-ins',
        detail: `${failures} failed sign-ins for ${maskEmail(user.email)} within ${windowMinutes} minutes. Account locked for ${lockMinutes} minutes.`,
        source: 'Auth service',
        dedupeKey: `lockout:${user.id}`,
      });
    }
  }
}
