import express, { Router } from 'express';
import { query, queryOne } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { imageType } from '../lib/image-type.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';
import { IMAGE_COLUMNS } from './images.js';

const router = Router();
const isAdmin = (req) => Boolean(req.user?.is_Admin);

// Customers see a product only when both it and its category are active
const VISIBLE = '((p.`is_Active` = 1 AND c.`is_Active` = 1) OR ?)';
const SELECT =
  'SELECT p.*, c.`name` AS `category_name` FROM `Products` p JOIN `Categories` c ON c.`id` = p.`category_id`';

async function findProduct(id, { includeInactive }) {
  const product = await queryOne(`${SELECT} WHERE p.\`id\` = ? AND ${VISIBLE}`, [
    id,
    includeInactive,
  ]);
  if (!product) throw notFound('Product');
  return product;
}

router.get('/', async (req, res) => {
  const { category_id, limit, offset } = schemas.productListQuery.parse(req.query);
  const where = [VISIBLE];
  const params = [isAdmin(req)];
  let position = 'order_number';
  if (category_id) {
    where.push('p.`category_id` = ?');
    params.push(category_id);
    position = 'order_number_by_category';
  }
  // Products without a position go last
  const sql = `${SELECT} WHERE ${where.join(' AND ')}
    ORDER BY p.\`${position}\` IS NULL, p.\`${position}\`, p.\`id\` LIMIT ? OFFSET ?`;
  res.json(await query(sql, [...params, limit, offset]));
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await findProduct(id, { includeInactive: isAdmin(req) }));
});

router.post('/', requireAdmin, async (req, res) => {
  const columns = schemas.productCreate.parse(req.body);
  const { insertId } = await query('INSERT INTO `Products` SET ?', [columns]);
  res.status(201).json(await findProduct(insertId, { includeInactive: true }));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const columns = schemas.productUpdate.parse(req.body);
  await query('UPDATE `Products` SET ? WHERE `id` = ?', [columns, id]);
  res.json(await findProduct(id, { includeInactive: true }));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const { affectedRows } = await query('DELETE FROM `Products` WHERE `id` = ?', [id]);
  if (!affectedRows) throw notFound('Product');
  res.status(204).end();
});

router.get('/:id/images', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  await findProduct(id, { includeInactive: isAdmin(req) });
  res.json(
    await query(
      `SELECT ${IMAGE_COLUMNS} FROM \`Images\` i WHERE i.\`product_id\` = ? AND (i.\`is_Active\` = 1 OR ?)
       ORDER BY i.\`order_number\` IS NULL, i.\`order_number\`, i.\`id\``,
      [id, isAdmin(req)],
    ),
  );
});

// The request body is the image file itself
router.post(
  '/:id/images',
  requireAdmin,
  express.raw({ type: 'image/*', limit: '10mb' }),
  async (req, res) => {
    const { id } = schemas.idParams.parse(req.params);
    const columns = schemas.imageCreateQuery.parse(req.query);
    if (!Buffer.isBuffer(req.body) || !imageType(req.body)) {
      throw new HttpError(415, 'Send a JPEG, PNG, WebP or GIF file as the request body');
    }
    await findProduct(id, { includeInactive: true });
    const { insertId } = await query('INSERT INTO `Images` SET ?', [
      { ...columns, product_id: id, blob: req.body },
    ]);
    res
      .status(201)
      .json(await queryOne(`SELECT ${IMAGE_COLUMNS} FROM \`Images\` i WHERE i.\`id\` = ?`, [insertId]));
  },
);

export default router;
