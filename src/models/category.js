import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';

const base = baseModel('Categories', 'Category');
const ACTIVE = ['`is_Active` = 1'];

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
    return this.findById(await base.insert(columns), { includeInactive: true });
  },
  async update(id, columns) {
    await base.update(id, columns);
    return this.findById(id, { includeInactive: true });
  },
  deactivate: (id) => base.deactivate(id),
};
