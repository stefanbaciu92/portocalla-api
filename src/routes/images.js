import { Router } from 'express';
import { imageType } from '../lib/image-type.js';
import { isAdmin } from '../lib/roles.js';
import * as schemas from '../lib/schemas.js';
import { requireAdmin } from '../middleware/auth.js';
import { Image } from '../models/image.js';

const router = Router();

// Returns the image file, so the address can be used directly in an <img> tag.
// Listing and uploading are under /api/products/:id/images.
router.get('/:id', async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  const file = await Image.findFile(id, { includeInactive: isAdmin(req.user) });
  res.set('Cross-Origin-Resource-Policy', 'cross-origin');
  res.type(imageType(file) ?? 'application/octet-stream').send(file);
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  res.json(await Image.update(id, schemas.imageUpdate.parse(req.body)));
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = schemas.idParams.parse(req.params);
  await Image.deactivate(id);
  res.status(204).end();
});

export default router;
