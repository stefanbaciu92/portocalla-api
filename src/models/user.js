import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import { hashPassword } from '../lib/passwords.js';
import { roleOf } from '../lib/roles.js';
import { baseModel, where } from './base.js';

const base = baseModel('Users', 'User');

// Swaps a plain password for its hash, so that only the hash is ever stored
async function toColumns({ password, ...columns }) {
  if (password !== undefined) columns.password_hash = await hashPassword(password);
  return columns;
}

const withRole = (user) => user && { ...user, role: roleOf(user) };

export const User = {
  // Removes the password hash. Use this on every user that leaves the API.
  toPublic({ password_hash, ...user }) {
    return user;
  },

  async list({ is_Active, limit, offset }) {
    const filter = where(is_Active !== undefined && ['`is_Active` = ?', is_Active]);
    const users = await query(`SELECT * FROM \`Users\` ${filter.sql} ORDER BY \`id\` LIMIT ? OFFSET ?`, [
      ...filter.params,
      limit,
      offset,
    ]);
    return users.map(withRole);
  },

  async findById(id) {
    const user = await queryOne('SELECT * FROM `Users` WHERE `id` = ?', [id]);
    if (!user) throw notFound('User');
    return withRole(user);
  },

  // These two return null when there is no match, for use when logging in
  async findByEmail(email) {
    return withRole(await queryOne('SELECT * FROM `Users` WHERE `email` = ?', [email]));
  },
  async findActiveById(id) {
    return withRole(
      await queryOne('SELECT * FROM `Users` WHERE `id` = ? AND `is_Active` = 1', [id]),
    );
  },

  async create(input) {
    return this.findById(await base.insert(await toColumns(input)));
  },
  async update(id, input) {
    await base.update(id, await toColumns(input));
    return this.findById(id);
  },
  deactivate: (id) => base.deactivate(id),
};
