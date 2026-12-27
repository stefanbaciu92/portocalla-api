import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import { imageType } from '../lib/image-type.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

// Everything except the file itself
export const IMAGE_COLUMNS = 'i.`id`, i.`product_id`, i.`order_number`, i.`is_Active`';

// Returns the image file, so the address can be used directly in an <img> tag
router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const image = await queryOne(
    `SELECT i.\`blob\` FROM \`Images\` i
     JOIN \`Products\` p ON p.\`id\` = i.\`product_id\`
     JOIN \`Categories\` c ON c.\`id\` = p.\`category_id\`
     WHERE i.\`id\` = ? AND ((i.\`is_Active\` = 1 AND p.\`is_Active\` = 1 AND c.\`is_Active\` = 1) OR ?)`,
    [id, Boolean(req.user?.is_Admin)],
  );
  if (!image) throw notFound('Image');
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.type(imageType(image.blob) ?? 'application/octet-stream').send(image.blob);
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const columns = schemas.imageUpdate.parse(req.body);
  await query('UPDATE `Images` SET ? WHERE `id` = ?', [columns, id]);
  const image = await queryOne(`SELECT ${IMAGE_COLUMNS} FROM \`Images\` i WHERE i.\`id\` = ?`, [id]);
  if (!image) throw notFound('Image');
  res.json(image);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const { affectedRows } = await query('DELETE FROM `Images` WHERE `id` = ?', [id]);
  if (!affectedRows) throw notFound('Image');
  res.status(204).end();
});

export default router;
