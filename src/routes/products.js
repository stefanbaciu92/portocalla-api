import express, { Router } from 'express';
import { HttpError } from '../lib/errors.js';
import { imageType } from '../lib/image-type.js';
import { resizeImage } from '../lib/resize-image.js';
import { isAdmin } from '../lib/roles.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';
import { Image } from '../models/image.js';
import { Product } from '../models/product.js';

const router = Router();

router.get('/', async (req, res) => {
  const options = schemas.productListQuery.parse(req.query);
  res.json(await Product.list({ ...options, includeInactive: isAdmin(req.user) }));
});

router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Product.findById(id, { includeInactive: isAdmin(req.user) }));
});

router.post('/', requireAdmin, async (req, res) => {
  res.status(201).json(await Product.create(schemas.productCreate.parse(req.body)));
});

router.put('/order', requireAdmin, async (req, res) => {
  await Product.setOrder(schemas.productOrder.parse(req.body));
  res.status(204).end();
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Product.update(id, schemas.productUpdate.parse(req.body)));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  await Product.deactivate(id);
  res.status(204).end();
});

router.get('/:id/images', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const visibility = { includeInactive: isAdmin(req.user) };
  await Product.findById(id, visibility);
  res.json(await Image.listByProduct(id, visibility));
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
    await Product.findById(id, { includeInactive: true });
    const blob = await resizeImage(req.body);
    res.status(201).json(await Image.create({ ...columns, product_id: id, blob }));
  },
);

export default router;
