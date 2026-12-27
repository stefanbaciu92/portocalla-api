import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../lib/errors.js';
import { checkPassword } from '../lib/passwords.js';
import * as schemas from '../lib/schemas.js';
import { createToken } from '../lib/tokens.js';
import { requireUser } from '../middleware/auth.js';
import { User } from '../models/user.js';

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

const session = (user) => ({ token: createToken(user), user: User.toPublic(user) });

// Customer sign-up. The account works at once and is never an admin.
router.post('/register', registerLimiter, async (req, res) => {
  const input = schemas.register.parse(req.body);
  const user = await User.create({ ...input, is_Admin: 0, is_Active: 1 });
  res.status(201).json(session(user));
});

router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = schemas.login.parse(req.body);
  const user = await User.findByEmail(email);
  const valid = await checkPassword(password, user?.password_hash);
  if (!valid || !user.is_Active) throw new HttpError(401, 'Wrong email or password');
  res.json(session(user));
});

// Works for guests too, whose role is "guest"
router.get('/me', (req, res) => res.json(User.toPublic(req.user)));

// Users can fill in what is missing, and change their phone number and address
router.patch('/me', requireUser, async (req, res) => {
  const input = schemas.profileUpdate.parse(req.body);
  res.json(User.toPublic(await User.updateProfile(req.user.id, input)));
});

export default router;
