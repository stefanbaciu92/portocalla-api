import { Router } from 'express';
import { query, queryOne } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import { hashPassword } from '../lib/passwords.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(requireAdmin);

export function publicUser({ password_hash, ...user }) {
  return user;
}

async function findUser(id) {
  const user = await queryOne('SELECT * FROM `Users` WHERE `id` = ?', [id]);
  if (!user) throw notFound('User');
  return publicUser(user);
}

async function toColumns({ password, ...columns }) {
  if (password !== undefined) columns.password_hash = await hashPassword(password);
  return columns;
}

router.get('/', async (req, res) => {
  const { limit, offset } = schemas.listQuery.parse(req.query);
  const users = await query('SELECT * FROM `Users` ORDER BY `id` LIMIT ? OFFSET ?', [limit, offset]);
  res.json(users.map(publicUser));
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await findUser(id));
});

router.post('/', async (req, res) => {
  const columns = await toColumns(schemas.userCreate.parse(req.body));
  const { insertId } = await query('INSERT INTO `Users` SET ?', [columns]);
  res.status(201).json(await findUser(insertId));
});

router.patch('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const input = schemas.userUpdate.parse(req.body);
  // Keeps at least one working admin account
  if (id === req.user.id && (input.is_Admin === 0 || input.is_Active === 0)) {
    throw new HttpError(409, 'You cannot disable or demote your own account');
  }
  await query('UPDATE `Users` SET ? WHERE `id` = ?', [await toColumns(input), id]);
  res.json(await findUser(id));
});

router.delete('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  if (id === req.user.id) throw new HttpError(409, 'You cannot delete your own account');
  const { affectedRows } = await query('DELETE FROM `Users` WHERE `id` = ?', [id]);
  if (!affectedRows) throw notFound('User');
  res.status(204).end();
});

export default router;
