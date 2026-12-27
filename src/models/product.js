import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';

const base = baseModel('Products', 'Product');
const SELECT = `SELECT p.*, c.\`name\` AS \`category_name\`
  FROM \`Products\` p JOIN \`Categories\` c ON c.\`id\` = p.\`category_id\``;

// Customers see a product only when both it and its category are active
const VISIBLE = ['p.`is_Active` = 1 AND c.`is_Active` = 1'];

export const Product = {
  async list({ includeInactive, is_Active, category_id, limit, offset }) {
    const filter = where(
      !includeInactive && VISIBLE,
      is_Active !== undefined && ['p.`is_Active` = ?', is_Active],
      category_id && ['p.`category_id` = ?', category_id],
    );
    const position = category_id ? 'p.`order_number_by_category`' : 'p.`order_number`';
    // Products without a position go last
    return query(
      `${SELECT} ${filter.sql}
       ORDER BY ${position} IS NULL, ${position}, p.\`id\` LIMIT ? OFFSET ?`,
      [...filter.params, limit, offset],
    );
  },

  async findById(id, { includeInactive }) {
    const filter = where(['p.`id` = ?', id], !includeInactive && VISIBLE);
    const product = await queryOne(`${SELECT} ${filter.sql}`, filter.params);
    if (!product) throw notFound('Product');
    return product;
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
