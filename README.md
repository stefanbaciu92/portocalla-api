# portocalla-api

E-commerce API: Node.js, Express and MySQL 8.4, run with Docker.

## Commands

| Command | What it does |
| --- | --- |
| `docker compose up` | Starts the database and the API. Keeps all data. |
| `docker compose up --build` | The same, after changing the code. |
| `docker compose -f docker-compose.rebuild.yml up` | **Deletes all data**, recreates the tables, adds the two admin users and starts everything. |
| `docker compose down` | Stops everything. Keeps all data. |

The API runs on http://localhost:3000 and MySQL on 127.0.0.1:1441. Both are reachable only from this computer.

Settings are in `.env`, which must never be committed. On a new computer, copy `.env.example` to `.env`, fill it in, and run the rebuild command once to get the admin users.

`database/init` runs only when the database is created or rebuilt. When you add a file there, also run it on an existing database whose data you want to keep.

`database/seed/01_admins.sql` holds the admins' password hashes. Keep the repository private.

## Endpoints

Log in, then send the token as `Authorization: Bearer <token>`. Tokens last 12 hours.
Customers and guests see only active categories, products and images. New records are inactive unless `is_Active` is sent.

| Method and path | Who | Notes |
| --- | --- | --- |
| `GET /health` | Everyone | |
| `POST /api/auth/register` | Everyone | Customer sign-up: `email`, `password` (8 characters or more), optional `first_name`, `last_name`, `phone_number`. Returns a token |
| `POST /api/auth/login` | Everyone | `email`, `password` |
| `GET /api/auth/me` | Logged in | |
| `GET, POST /api/users` and `GET, PATCH, DELETE /api/users/:id` | Admin | Send `password`; only its hash is stored |
| `GET /api/categories`, `GET /api/categories/:id` | Everyone | |
| `POST /api/categories`, `PATCH, DELETE /api/categories/:id` | Admin | |
| `GET /api/products`, `GET /api/products/:id` | Everyone | `?category_id=` filters |
| `POST /api/products`, `PATCH, DELETE /api/products/:id` | Admin | |
| `GET /api/products/:id/images` | Everyone | Details only |
| `POST /api/products/:id/images` | Admin | Body is the image file (JPEG, PNG, WebP or GIF, up to 10 MB); `?order_number=&is_Active=` |
| `GET /api/images/:id` | Everyone | The image file |
| `PATCH, DELETE /api/images/:id` | Admin | |
| `POST /api/orders` | Everyone | `first_name`, `last_name`, `address`, `items: [{ product_id, quantity }]` |
| `GET /api/orders`, `GET /api/orders/:id` | Logged in | Customers see their own, admins see all |
| `PATCH, DELETE /api/orders/:id` | Admin | `status`, `awb`, `courier` and the address fields |

Lists take `?limit=` (up to 100, default 50) and `?offset=`.
