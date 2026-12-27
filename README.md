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
Every request has a role, shown by `GET /api/auth/me`:

- **guest**: no token. Can browse and place orders. Guests have no row in `Users`.
- **customer**: logged in. Can also see their own orders.
- **admin**: logged in with `is_Admin` 1. Can manage everything.

`DELETE` never removes a row. It sets `is_Active` to 0, which hides the record from customers and guests, and stops a deleted user from logging in. To restore a record, `PATCH` it with `{"is_Active": 1}`. Deleting a category also hides its products.

New users, categories, products and images are inactive unless `is_Active` is sent. Sign-ups and orders are active at once. Admins see inactive records too, and can filter lists with `?is_Active=1` or `?is_Active=0`.

| Method and path | Who | Notes |
| --- | --- | --- |
| `GET /health` | Everyone | |
| `POST /api/auth/register` | Everyone | Customer sign-up: `email`, `password` (8 characters or more), optional `first_name`, `last_name`, `phone_number`. Returns a token |
| `POST /api/auth/login` | Everyone | `email`, `password` |
| `GET /api/auth/me` | Everyone | Who you are, including `role` |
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
| `PATCH, DELETE /api/orders/:id` | Admin | `status`, `awb`, `courier`, `is_Active`, the names and `address` |

Lists take `?limit=` (up to 100, default 50) and `?offset=`.
