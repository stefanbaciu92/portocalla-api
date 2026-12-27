import { queryOne } from '../db.js';
import { HttpError } from '../lib/errors.js';
import { readToken, tokenMatchesUser } from '../lib/tokens.js';

// Sets req.user when a valid token is sent. Requests without a token continue
// as guests, and requests with a bad token are refused.
export async function authenticate(req, res, next) {
  const header = req.get('authorization');
  if (!header) return next();

  const [scheme, token] = header.split(' ');
  let payload;
  try {
    if (scheme.toLowerCase() !== 'bearer') throw new Error('Not a bearer token');
    payload = readToken(token);
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  // Read from the database each time, so that disabling a user takes effect at once
  const user = await queryOne('SELECT * FROM `Users` WHERE `id` = ? AND `is_Active` = 1', [
    payload.sub,
  ]);
  if (!user || !tokenMatchesUser(payload, user)) {
    throw new HttpError(401, 'Invalid or expired token');
  }
  req.user = user;
  next();
}

export function requireUser(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Log in first');
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) throw new HttpError(401, 'Log in first');
  if (!req.user.is_Admin) throw new HttpError(403, 'Admins only');
  next();
}
