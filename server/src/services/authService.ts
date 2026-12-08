import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '../../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

export const ALLOWED_EMAILS = ['dinis.ps@hotmail.com', 'filipa2004@gmail.com'] as const;
export const INITIAL_PASSWORD = 'teste';
export const SESSION_COOKIE_NAME = 'veredito_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 dias

export interface StoredUser {
  email: string;
  passwordHash: string;
  mustChangePassword: boolean;
  updatedAt: string;
}

export interface PublicUser {
  email: string;
  mustChangePassword: boolean;
}

export interface AuthenticatedRequest extends Request {
  authUser?: PublicUser;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  const fromEnv = (process.env.SESSION_SECRET ?? '').trim();
  if (fromEnv.length >= 16) return fromEnv;

  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, 'utf8');
  return generated;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isAllowedEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return (ALLOWED_EMAILS as readonly string[]).includes(normalized);
}

function loadUsers(): StoredUser[] {
  ensureDataDir();
  let users: StoredUser[] = [];

  if (fs.existsSync(USERS_FILE)) {
    try {
      const raw = fs.readFileSync(USERS_FILE, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) {
        users = parsed.filter(
          (u): u is StoredUser =>
            Boolean(u) &&
            typeof u.email === 'string' &&
            typeof u.passwordHash === 'string' &&
            typeof u.mustChangePassword === 'boolean' &&
            isAllowedEmail(u.email),
        );
      }
    } catch {
      users = [];
    }
  }

  let changed = false;
  for (const allowedEmail of ALLOWED_EMAILS) {
    if (!users.some((u) => normalizeEmail(u.email) === allowedEmail)) {
      users.push({
        email: allowedEmail,
        passwordHash: hashPassword(INITIAL_PASSWORD),
        mustChangePassword: true,
        updatedAt: new Date().toISOString(),
      });
      changed = true;
    }
  }

  if (changed || !fs.existsSync(USERS_FILE)) {
    saveUsers(users);
  }

  return users;
}

function saveUsers(users: StoredUser[]) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

export function getPublicUser(email: string): PublicUser | null {
  const normalized = normalizeEmail(email);
  if (!isAllowedEmail(normalized)) return null;
  const users = loadUsers();
  const found = users.find((u) => normalizeEmail(u.email) === normalized);
  if (!found) return null;
  return {
    email: found.email,
    mustChangePassword: found.mustChangePassword,
  };
}

export function authenticateUser(email: string, password: string): PublicUser | null {
  const normalized = normalizeEmail(email);
  if (!isAllowedEmail(normalized)) return null;

  const users = loadUsers();
  const found = users.find((u) => normalizeEmail(u.email) === normalized);
  if (!found) return null;

  if (!verifyPasswordHash(password, found.passwordHash)) {
    return null;
  }

  return {
    email: found.email,
    mustChangePassword: found.mustChangePassword,
  };
}

export function updateUserPassword(email: string, newPassword: string): PublicUser | null {
  const normalized = normalizeEmail(email);
  if (!isAllowedEmail(normalized)) return null;

  const users = loadUsers();
  const idx = users.findIndex((u) => normalizeEmail(u.email) === normalized);
  if (idx === -1) return null;

  users[idx] = {
    ...users[idx],
    passwordHash: hashPassword(newPassword),
    mustChangePassword: false,
    updatedAt: new Date().toISOString(),
  };
  saveUsers(users);

  return {
    email: users[idx].email,
    mustChangePassword: false,
  };
}

interface SessionPayload {
  email: string;
  exp: number;
}

export function createSessionToken(email: string): string {
  const payload: SessionPayload = {
    email: normalizeEmail(email),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): PublicUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as SessionPayload;
    if (!payload.email || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return getPublicUser(payload.email);
  } catch {
    return null;
  }
}

export function extractSessionToken(req: Request): string | null {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(';')) {
    const trimmed = part.trim();
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const name = trimmed.slice(0, eqIdx).trim();
    if (name === SESSION_COOKIE_NAME) {
      return decodeURIComponent(trimmed.slice(eqIdx + 1));
    }
  }
  return null;
}

export function setSessionCookie(res: Response, email: string) {
  const token = createSessionToken(email);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res: Response) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
  });
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractSessionToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sessão expirada ou não autenticada. Inicia sessão para continuar.' });
    return;
  }

  const user = verifySessionToken(token);
  if (!user) {
    clearSessionCookie(res);
    res.status(401).json({ error: 'Sessão inválida. Inicia sessão novamente.' });
    return;
  }

  req.authUser = user;
  next();
}
