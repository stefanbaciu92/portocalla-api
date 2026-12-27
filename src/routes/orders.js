import { Router } from 'express';
import { isAdmin } from '../lib/roles.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin, requireUser } from '../middleware/auth.js';
import { Order } from '../models/order.js';

const router = Router();

// Admins see every order, customers only their own
const ownerId = (req) => (isAdmin(req.user) ? undefined : req.user.id);

router.get('/', requireUser, async (req, res) => {
  const options = schemas.listQuery.parse(req.query);
  res.json(await Order.list({ ...options, ownerId: ownerId(req) }));
});

router.get('/:id', requireUser, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Order.findById(id, { ownerId: ownerId(req) }));
});

// Open to guests. A logged-in customer's order is linked to their account.
router.post('/', async (req, res) => {
  res.status(201).json(await Order.create(schemas.orderCreate.parse(req.body), req.user.id));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Order.update(id, schemas.orderUpdate.parse(req.body)));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  await Order.deactivate(id);
  res.status(204).end();
});

export default router;
