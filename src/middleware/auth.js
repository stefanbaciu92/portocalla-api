import { HttpError } from '../lib/errors.js';
import { GUEST, isAdmin, isGuest } from '../lib/roles.js';
import { readToken, tokenMatchesUser } from '../lib/tokens.js';
import { User } from '../models/user.js';

// Sets req.user from the login token (a JWT). Requests without a token continue
// as the guest user, and requests with a bad token are refused.
export async function authenticate(req, res, next) {
  req.user = GUEST;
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
  const user = await User.findActiveById(payload.sub);
  if (!user || !tokenMatchesUser(payload, user)) {
    throw new HttpError(401, 'Invalid or expired token');
  }
  req.user = user;
  next();
}

export function requireUser(req, res, next) {
  if (isGuest(req.user)) throw new HttpError(401, 'Log in first');
  next();
}

export function requireAdmin(req, res, next) {
  if (isGuest(req.user)) throw new HttpError(401, 'Log in first');
  if (!isAdmin(req.user)) throw new HttpError(403, 'Admins only');
  next();
}
