import { Router } from 'express';
import { query, queryOne, transaction } from '../db.js';
import { HttpError, notFound } from '../lib/errors.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin, requireUser } from '../middleware/auth.js';

const router = Router();

async function findOrder(id) {
  const order = await queryOne('SELECT * FROM `Orders` WHERE `id` = ?', [id]);
  if (!order) throw notFound('Order');
  order.items = await query(
    `SELECT oi.\`product_id\`, p.\`name\`, oi.\`quantity\`
     FROM \`Order_Items\` oi JOIN \`Products\` p ON p.\`id\` = oi.\`product_id\`
     WHERE oi.\`order_id\` = ? ORDER BY oi.\`id\``,
    [id],
  );
  return order;
}

// Admins see every order, customers only their own
router.get('/', requireUser, async (req, res) => {
  const { limit, offset } = schemas.listQuery.parse(req.query);
  res.json(
    await query(
      'SELECT * FROM `Orders` WHERE `user_id` = ? OR ? ORDER BY `id` DESC LIMIT ? OFFSET ?',
      [req.user.id, Boolean(req.user.is_Admin), limit, offset],
    ),
  );
});

router.get('/:id', requireUser, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const order = await findOrder(id);
  if (!req.user.is_Admin && order.user_id !== req.user.id) throw notFound('Order');
  res.json(order);
});

// Open to guests. A logged-in customer's order is linked to their account.
router.post('/', async (req, res) => {
  const { items, ...details } = schemas.orderCreate.parse(req.body);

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
      { ...details, status: 'new', user_id: req.user?.id ?? null },
    ]);
    await connection.query(
      'INSERT INTO `Order_Items` (`order_id`, `product_id`, `quantity`) VALUES ?',
      [items.map((item) => [insertId, item.product_id, item.quantity])],
    );
    return insertId;
  });

  res.status(201).json(await findOrder(orderId));
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const columns = schemas.orderUpdate.parse(req.body);
  await query('UPDATE `Orders` SET ? WHERE `id` = ?', [columns, id]);
  res.json(await findOrder(id));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const { affectedRows } = await query('DELETE FROM `Orders` WHERE `id` = ?', [id]);
  if (!affectedRows) throw notFound('Order');
  res.status(204).end();
});

export default router;
