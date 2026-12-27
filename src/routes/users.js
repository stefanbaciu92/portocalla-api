import { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';
import { User } from '../models/user.js';

const router = Router();
router.use(requireAdmin);

router.get('/', async (req, res) => {
  const users = await User.list(schemas.listQuery.parse(req.query));
  res.json(users.map(User.toPublic));
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(User.toPublic(await User.findById(id)));
});

router.post('/', async (req, res) => {
  const user = await User.create(schemas.userCreate.parse(req.body));
  res.status(201).json(User.toPublic(user));
});

router.patch('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const input = schemas.userUpdate.parse(req.body);
  // Keeps at least one working admin account
  if (id === req.user.id && (input.is_Admin === 0 || input.is_Active === 0)) {
    throw new HttpError(409, 'You cannot disable or demote your own account');
  }
  res.json(User.toPublic(await User.update(id, input)));
});

router.delete('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  if (id === req.user.id) throw new HttpError(409, 'You cannot delete your own account');
  await User.deactivate(id);
  res.status(204).end();
});

export default router;
