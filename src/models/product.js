import { query, queryOne, transaction } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';
import { MAIN_IMAGE_ID } from './image.js';

const base = baseModel('Products', 'Product');
const SELECT = `SELECT p.*, c.\`name\` AS \`category_name\`,
  c.\`is_Active\` AS \`category_is_Active\`,
  ${MAIN_IMAGE_ID}
  FROM \`Products\` p JOIN \`Categories\` c ON c.\`id\` = p.\`category_id\``;

// Customers see a product only when both it and its category are active
const VISIBLE = ['p.`is_Active` = 1 AND c.`is_Active` = 1'];

// Runs one change to the product order at a time. Locking the categories makes
// others wait, so that two products can't get the same position.
function changeOrder(work) {
  return transaction(async (connection) => {
    await connection.query('SELECT `id` FROM `Categories` FOR UPDATE');
    return work(connection);
  });
}

async function lastInCategory(connection, categoryId) {
  const [[{ last }]] = await connection.query(
    'SELECT COALESCE(MAX(`order_number_by_category`), 0) AS `last` FROM `Products` WHERE `category_id` = ?',
    [categoryId],
  );
  return last;
}

export const Product = {
  async list({ includeInactive, is_Active, category_id, limit, offset }) {
    const filter = where(
      !includeInactive && VISIBLE,
      is_Active !== undefined && ['p.`is_Active` = ?', is_Active],
      category_id && ['p.`category_id` = ?', category_id],
    );
    const position = category_id ? 'p.`order_number_by_category`' : 'p.`order_number`';
    // Products that customers can't see go last
    return query(
      `${SELECT} ${filter.sql}
       ORDER BY (${VISIBLE[0]}) DESC, ${position}, p.\`id\` LIMIT ? OFFSET ?`,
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
    const id = await changeOrder(async (connection) => {
      const [[{ last }]] = await connection.query(
        'SELECT COALESCE(MAX(`order_number`), 0) AS `last` FROM `Products`',
      );
      const positions = {
        order_number: last + 1,
        order_number_by_category: (await lastInCategory(connection, columns.category_id)) + 1,
      };
      const [{ insertId }] = await connection.query('INSERT INTO `Products` SET ?', [
        { ...columns, ...positions },
      ]);
      return insertId;
    });
    return this.findById(id, { includeInactive: true });
  },

  async update(id, columns) {
    if (columns.category_id === undefined) {
      await base.update(id, columns);
    } else {
      await changeOrder(async (connection) => {
        const [[product]] = await connection.query(
          'SELECT `category_id` FROM `Products` WHERE `id` = ?',
          [id],
        );
        if (!product) throw notFound('Product');
        const changes = { ...columns };
        // A product that moves to another category goes last there
        if (product.category_id !== columns.category_id) {
          changes.order_number_by_category =
            (await lastInCategory(connection, columns.category_id)) + 1;
        }
        await connection.query('UPDATE `Products` SET ? WHERE `id` = ?', [changes, id]);
      });
    }
    return this.findById(id, { includeInactive: true });
  },

  // Numbers the products 1, 2, 3... as listed: those of one category, or all of them
  async setOrder({ category_id, product_ids }) {
    await changeOrder(async (connection) => {
      const filter = where(category_id && ['`category_id` = ?', category_id]);
      const [current] = await connection.query(
        `SELECT \`id\` FROM \`Products\` ${filter.sql}`,
        filter.params,
      );
      const listed = new Set(product_ids);
      if (current.length !== listed.size || !current.every(({ id }) => listed.has(id))) {
        throw new HttpError(409, 'The products have changed in the meantime. Try again');
      }
      const column = category_id ? 'order_number_by_category' : 'order_number';
      await connection.query('UPDATE `Products` SET ?? = FIELD(`id`, ?) WHERE `id` IN (?)', [
        column,
        product_ids,
        product_ids,
      ]);
    });
  },

  deactivate: (id) => base.deactivate(id),
};
