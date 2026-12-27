import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { notFound } from '../lib/errors.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();

async function findCategory(id, { includeInactive }) {
  const category = await queryOne(
    'SELECT * FROM `Categories` WHERE `id` = ? AND (`is_Active` = 1 OR ?)',
    [id, includeInactive],
  );
  if (!category) throw notFound('Category');
  return category;
}

const isAdmin = (req) => Boolean(req.user?.is_Admin);

router.get('/', async (req, res) => {
  const { limit, offset } = schemas.listQuery.parse(req.query);
  res.json(
    await query(
      'SELECT * FROM `Categories` WHERE `is_Active` = 1 OR ? ORDER BY `name`, `id` LIMIT ? OFFSET ?',
      [isAdmin(req), limit, offset],
    ),
  );
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await findCategory(id, { includeInactive: isAdmin(req) }));
});

router.post('/', requireAdmin, async (req, res) => {
  const columns = schemas.categoryCreate.parse(req.body);
  const { insertId } = await query('INSERT INTO `Categories` SET ?', [columns]);
  res.status(201).json(await findCategory(insertId, { includeInactive: true }));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const columns = schemas.categoryUpdate.parse(req.body);
  await query('UPDATE `Categories` SET ? WHERE `id` = ?', [columns, id]);
  res.json(await findCategory(id, { includeInactive: true }));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const { affectedRows } = await query('DELETE FROM `Categories` WHERE `id` = ?', [id]);
  if (!affectedRows) throw notFound('Category');
  res.status(204).end();
});

export default router;
