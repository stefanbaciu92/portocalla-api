import bcrypt from 'bcryptjs';

const ROUNDS = 12;

// Compared against when an email is unknown, so that the response time does
// not reveal which emails have an account.
const dummyHash = bcrypt.hash('no-such-user', ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

export async function checkPassword(password, hash) {
  const matches = await bcrypt.compare(password, hash ?? (await dummyHash));
  return Boolean(hash) && matches;
}
