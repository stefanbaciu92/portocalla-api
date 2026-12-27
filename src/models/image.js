import { query, queryOne, transaction } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { baseModel, where } from './base.js';

const base = baseModel('Images', 'Image');

// Counts active images only, because deleted ones stay in the table
const MAX_PER_PRODUCT = 5;

// Runs a write that adds an active image. Locking the product makes uploads to
// it wait for each other, so that two at once cannot both take the last place.
function withFreePlace(productId, write) {
  return transaction(async (connection) => {
    await connection.query('SELECT `id` FROM `Products` WHERE `id` = ? FOR UPDATE', [productId]);
    const [[{ total }]] = await connection.query(
      'SELECT COUNT(*) AS `total` FROM `Images` WHERE `product_id` = ? AND `is_Active` = 1',
      [productId],
    );
    if (total >= MAX_PER_PRODUCT) {
      throw new HttpError(409, `A product can have at most ${MAX_PER_PRODUCT} images`);
    }
    return write(connection);
  });
}

// Everything except the file itself
const DETAILS = '`id`, `product_id`, `order_number`, `is_Active`';

// Images without a position go last. The first one is the product's main image.
const IMAGE_ORDER = '`order_number` IS NULL, `order_number`, `id`';

// For the SELECT of a query that calls the Products table p
export const MAIN_IMAGE_ID = `(SELECT \`id\` FROM \`Images\`
  WHERE \`product_id\` = p.\`id\` AND \`is_Active\` = 1
  ORDER BY ${IMAGE_ORDER} LIMIT 1) AS \`main_image_id\``;

export const Image = {
  async listByProduct(productId, { includeInactive }) {
    const filter = where(['`product_id` = ?', productId], !includeInactive && ['`is_Active` = 1']);
    return query(
      `SELECT ${DETAILS} FROM \`Images\` ${filter.sql} ORDER BY ${IMAGE_ORDER}`,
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
    if (!columns.is_Active) return this.findDetails(await base.insert(columns));
    const id = await withFreePlace(columns.product_id, async (connection) => {
      const [{ insertId }] = await connection.query('INSERT INTO `Images` SET ?', [columns]);
      return insertId;
    });
    return this.findDetails(id);
  },
  async update(id, columns) {
    const image = await this.findDetails(id);
    if (columns.is_Active && !image.is_Active) {
      await withFreePlace(image.product_id, (connection) =>
        connection.query('UPDATE `Images` SET ? WHERE `id` = ?', [columns, id]),
      );
    } else {
      await base.update(id, columns);
    }
    return this.findDetails(id);
  },
  deactivate: (id) => base.deactivate(id),
};
