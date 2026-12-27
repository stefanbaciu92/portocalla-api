import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { query } from './db.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler, notFoundHandler } from './middleware/errors.js';
import auth from './routes/auth.js';
import categories from './routes/categories.js';
import images from './routes/images.js';
import orders from './routes/orders.js';
import products from './routes/products.js';
import users from './routes/users.js';

export const app = express();

app.use(helmet());
app.use(cors()); // logins use a header, not cookies, so any origin is safe
app.use(express.json({ limit: '100kb' }));

app.get('/health', async (req, res) => {
  await query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/api', authenticate);
app.use('/api/auth', auth);
app.use('/api/users', users);
app.use('/api/categories', categories);
app.use('/api/products', products);
app.use('/api/images', images);
app.use('/api/orders', orders);

app.use(notFoundHandler);
app.use(errorHandler);
