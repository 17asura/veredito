import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  authenticateUser,
  clearSessionCookie,
  extractSessionToken,
  INITIAL_PASSWORD,
  isAllowedEmail,
  requireAuth,
  setSessionCookie,
  updateUserPassword,
  verifySessionToken,
  type AuthenticatedRequest,
} from '../services/authService.js';

export const authRouter = Router();

const LoginSchema = z.object({
  email: z.string().trim().email('Indica um endereço de email válido.'),
  password: z.string().min(1, 'Indica a tua palavra-passe.').max(128),
});

const ChangePasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'A nova palavra-passe deve ter pelo menos 6 caracteres.')
      .max(128, 'A palavra-passe é demasiado longa.'),
    confirmPassword: z.string().min(1, 'Confirma a nova palavra-passe.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As duas palavras-passe não coincidem.',
    path: ['confirmPassword'],
  });

authRouter.get('/me', (req: Request, res: Response) => {
  const token = extractSessionToken(req);
  if (!token) {
    res.json({ authenticated: false });
    return;
  }

  const user = verifySessionToken(token);
  if (!user) {
    clearSessionCookie(res);
    res.json({ authenticated: false });
    return;
  }

  res.json({
    authenticated: true,
    user,
  });
});

authRouter.post('/login', (req: Request, res: Response) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Credenciais inválidas.' });
    return;
  }

  const { email, password } = parsed.data;
  if (!isAllowedEmail(email)) {
    res.status(403).json({
      error: 'Este email não tem acesso autorizado ao Veredito.',
    });
    return;
  }

  const user = authenticateUser(email, password);
  if (!user) {
    res.status(401).json({
      error: 'Palavra-passe incorreta. Tenta novamente.',
    });
    return;
  }

  setSessionCookie(res, user.email);
  res.json({ user });
});

authRouter.post('/change-password', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const currentUser = req.authUser;
  if (!currentUser) {
    res.status(401).json({ error: 'Sessão não autenticada.' });
    return;
  }

  const parsed = ChangePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Dados inválidos para alterar a palavra-passe.',
    });
    return;
  }

  if (parsed.data.newPassword === INITIAL_PASSWORD) {
    res.status(400).json({
      error: 'Escolhe uma palavra-passe pessoal diferente da inicial ("teste").',
    });
    return;
  }

  const updated = updateUserPassword(currentUser.email, parsed.data.newPassword);
  if (!updated) {
    res.status(404).json({ error: 'Utilizadora não encontrada.' });
    return;
  }

  setSessionCookie(res, updated.email);
  res.json({ ok: true, user: updated });
});

authRouter.post('/logout', (_req: Request, res: Response) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});
