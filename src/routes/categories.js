import { Router } from 'express';
import { isAdmin } from '../lib/roles.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';
import { Category } from '../models/category.js';

const router = Router();

router.get('/', async (req, res) => {
  const options = schemas.listQuery.parse(req.query);
  res.json(await Category.list({ ...options, includeInactive: isAdmin(req.user) }));
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Category.findById(id, { includeInactive: isAdmin(req.user) }));
});

router.post('/', requireAdmin, async (req, res) => {
  res.status(201).json(await Category.create(schemas.categoryCreate.parse(req.body)));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Category.update(id, schemas.categoryUpdate.parse(req.body)));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  await Category.deactivate(id);
  res.status(204).end();
});

export default router;
