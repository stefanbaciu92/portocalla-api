import { query, queryOne, transaction } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';
import { MAIN_IMAGE_ID } from './image.js';

const base = baseModel('Orders', 'Order');

// Customers see their own active orders. Leave ownerId out to see every order.
const visibleTo = (ownerId) =>
  ownerId !== undefined && ['`user_id` = ? AND `is_Active` = 1', ownerId];

export const Order = {
  async list({ ownerId, is_Active, limit, offset }) {
    const filter = where(
      visibleTo(ownerId),
      is_Active !== undefined && ['`is_Active` = ?', is_Active],
    );
    return query(`SELECT * FROM \`Orders\` ${filter.sql} ORDER BY \`id\` DESC LIMIT ? OFFSET ?`, [
      ...filter.params,
      limit,
      offset,
    ]);
  },

  async findById(id, { ownerId } = {}) {
    const filter = where(['`id` = ?', id], visibleTo(ownerId));
    const order = await queryOne(`SELECT * FROM \`Orders\` ${filter.sql}`, filter.params);
    if (!order) throw notFound('Order');
    order.items = await query(
      `SELECT oi.\`product_id\`, p.\`name\`, oi.\`quantity\`, ${MAIN_IMAGE_ID}
       FROM \`Order_Items\` oi JOIN \`Products\` p ON p.\`id\` = oi.\`product_id\`
       WHERE oi.\`order_id\` = ? ORDER BY oi.\`id\``,
      [id],
    );
    return order;
  },

  // userId is null for guests
  async create({ items, ...details }, userId) {
    const orderId = await transaction(async (connection) => {
      const productIds = items.map((item) => item.product_id);
      const [available] = await connection.query(
        `SELECT p.\`id\` FROM \`Products\` p JOIN \`Categories\` c ON c.\`id\` = p.\`category_id\`
         WHERE p.\`id\` IN (?) AND p.\`is_Active\` = 1 AND c.\`is_Active\` = 1`,
        [productIds],
      );
      const availableIds = new Set(available.map((product) => product.id));
      const missing = productIds.filter((id) => !availableIds.has(id));
      if (missing.length) {
        throw new HttpError(400, `Products not available: ${missing.join(', ')}`);
      }

      const [{ insertId }] = await connection.query('INSERT INTO `Orders` SET ?', [
        { ...details, status: 'new', user_id: userId, is_Active: 1 },
      ]);
      await connection.query(
        'INSERT INTO `Order_Items` (`order_id`, `product_id`, `quantity`) VALUES ?',
        [items.map((item) => [insertId, item.product_id, item.quantity])],
      );
      return insertId;
    });
    return this.findById(orderId);
  },

  async update(id, columns) {
    await base.update(id, columns);
    return this.findById(id);
  },
  deactivate: (id) => base.deactivate(id),
};
