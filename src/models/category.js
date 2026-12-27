import { query, queryOne } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';

const base = baseModel('Categories', 'Category');
const ACTIVE = ['`is_Active` = 1'];

// The unique key on the name has the final say. This check comes first to give
// a clear message, which also covers inactive categories.
async function requireFreeName(name, ownId = 0) {
  const other = await queryOne(
    'SELECT `name`, `is_Active` FROM `Categories` WHERE `name` = ? AND `id` <> ? LIMIT 1',
    [name, ownId],
  );
  if (!other) return;
  const state = other.is_Active ? '' : ', but it is inactive';
  throw new HttpError(409, `A category named "${other.name}" already exists${state}`);
}

export const Category = {
  async list({ includeInactive, is_Active, limit, offset }) {
    const filter = where(
      !includeInactive && ACTIVE,
      is_Active !== undefined && ['`is_Active` = ?', is_Active],
    );
    return query(
      `SELECT * FROM \`Categories\` ${filter.sql} ORDER BY \`name\`, \`id\` LIMIT ? OFFSET ?`,
      [...filter.params, limit, offset],
    );
  },

  async findById(id, { includeInactive }) {
    const filter = where(['`id` = ?', id], !includeInactive && ACTIVE);
    const category = await queryOne(`SELECT * FROM \`Categories\` ${filter.sql}`, filter.params);
    if (!category) throw notFound('Category');
    return category;
  },

  async create(columns) {
    await requireFreeName(columns.name);
    return this.findById(await base.insert(columns), { includeInactive: true });
  },
  async update(id, columns) {
    if (columns.name !== undefined) await requireFreeName(columns.name, id);
    await base.update(id, columns);
    return this.findById(id, { includeInactive: true });
  },
  deactivate: (id) => base.deactivate(id),
};
