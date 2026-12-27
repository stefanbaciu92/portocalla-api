import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { query, queryOne } from '../db.js';
import { HttpError } from '../lib/errors.js';
import { checkPassword, hashPassword } from '../lib/passwords.js';
import * as schemas from '../lib/schemas.js';
import { createToken } from '../lib/tokens.js';
import { requireUser } from '../middleware/auth.js';
import { publicUser } from './users.js';

const router = Router();

// Only failed logins count
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: { error: 'Too many failed logins. Try again in 15 minutes.' },
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: 'Too many sign-ups. Try again in 15 minutes.' },
});

// Customer sign-up. The account works at once and is never an admin.
router.post('/register', registerLimiter, async (req, res) => {
  const { password, ...columns } = schemas.register.parse(req.body);
  const { insertId } = await query('INSERT INTO `Users` SET ?', [
    { ...columns, password_hash: await hashPassword(password), is_Admin: 0, is_Active: 1 },
  ]);
  const user = await queryOne('SELECT * FROM `Users` WHERE `id` = ?', [insertId]);
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
});

router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = schemas.login.parse(req.body);
  const user = await queryOne('SELECT * FROM `Users` WHERE `email` = ?', [email]);
  const valid = await checkPassword(password, user?.password_hash);
  if (!valid || !user.is_Active) throw new HttpError(401, 'Wrong email or password');
  res.json({ token: createToken(user), user: publicUser(user) });
});

router.get('/me', requireUser, (req, res) => res.json(publicUser(req.user)));

export default router;
