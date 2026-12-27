import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';

const base = baseModel('Images', 'Image');

// Everything except the file itself
const DETAILS = '`id`, `product_id`, `order_number`, `is_Active`';

export const Image = {
  async listByProduct(productId, { includeInactive }) {
    const filter = where(['`product_id` = ?', productId], !includeInactive && ['`is_Active` = 1']);
    return query(
      `SELECT ${DETAILS} FROM \`Images\` ${filter.sql}
       ORDER BY \`order_number\` IS NULL, \`order_number\`, \`id\``,
      filter.params,
    );
  },

  async findDetails(id) {
    const image = await queryOne(`SELECT ${DETAILS} FROM \`Images\` WHERE \`id\` = ?`, [id]);
    if (!image) throw notFound('Image');
    return image;
  },

  // Customers get a file only when the image, its product and its category are all active
  async findFile(id, { includeInactive }) {
    const filter = where(
      ['i.`id` = ?', id],
      !includeInactive && ['i.`is_Active` = 1 AND p.`is_Active` = 1 AND c.`is_Active` = 1'],
    );
    const image = await queryOne(
      `SELECT i.\`blob\` FROM \`Images\` i
       JOIN \`Products\` p ON p.\`id\` = i.\`product_id\`
       JOIN \`Categories\` c ON c.\`id\` = p.\`category_id\` ${filter.sql}`,
      filter.params,
    );
    if (!image) throw notFound('Image');
    return image.blob;
  },

  async create(columns) {
    return this.findDetails(await base.insert(columns));
  },
  async update(id, columns) {
    await base.update(id, columns);
    return this.findDetails(id);
  },
  deactivate: (id) => base.deactivate(id),
};
