import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  throw new Error('JWT_SECRET must be set to at least 32 characters');
}

// Ties a token to the user's current password. The token stops working when
// the password changes, or when a database rebuild gives the id to someone else.
const fingerprint = (user) =>
  createHash('sha256').update(user.password_hash ?? '').digest('hex').slice(0, 32);

export const createToken = (user) =>
  jwt.sign({ pwd: fingerprint(user) }, secret, {
    algorithm: 'HS256',
    subject: String(user.id),
    expiresIn: '12h',
  });

export const readToken = (token) => jwt.verify(token, secret, { algorithms: ['HS256'] });

export const tokenMatchesUser = (payload, user) => payload.pwd === fingerprint(user);
