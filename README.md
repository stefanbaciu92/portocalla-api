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

`database/init/schema.sql` creates every table in its current form. It runs only when the database is created or rebuilt. When you change it, also run the matching `ALTER TABLE` on an existing database whose data you want to keep.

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
| `POST /api/auth/register` | Everyone | Customer sign-up: `email`, `password` (8 characters or more), optional `first_name`, `last_name`, `phone_number`, `address`. Returns a token |
| `POST /api/auth/login` | Everyone | `email`, `password` |
| `GET /api/auth/me` | Everyone | Who you are, including `role` |
| `PATCH /api/auth/me` | Logged in | Your own profile: `phone_number` and `address` at any time, `first_name` and `last_name` only while they are empty |
| `GET, POST /api/users` and `GET, PATCH, DELETE /api/users/:id` | Admin | Send `password`; only its hash is stored |
| `GET /api/categories`, `GET /api/categories/:id` | Everyone | |
| `POST /api/categories`, `PATCH, DELETE /api/categories/:id` | Admin | Each name can be used once, inactive categories included |
| `GET /api/products`, `GET /api/products/:id` | Everyone | `?category_id=` filters. Admins also get inactive products and products in inactive categories, listed last. `main_image_id` is the product's first active image, or null |
| `POST /api/products`, `PATCH, DELETE /api/products/:id` | Admin | `name`, `price`, `quantity` (pieces in stock, 0 or more), `category_id`, optional `description` (up to 5000 characters). New products go last in the shop and in their category |
| `PUT /api/products/order` | Admin | `product_ids`: every product in the order to show them. With `category_id`: every product of that category, for the order inside it |
| `GET /api/products/:id/images` | Everyone | Details only, in display order: by `order_number`, lowest first |
| `POST /api/products/:id/images` | Admin | Body is the image file (JPEG, PNG, WebP or GIF, up to 10 MB), saved as a JPEG of at most 1080 x 1440 pixels; `?order_number=&is_Active=`. At most 5 active images per product |
| `GET /api/images/:id` | Everyone | The image file |
| `PATCH, DELETE /api/images/:id` | Admin | |
| `POST /api/orders` | Everyone | `first_name`, `last_name`, `address`, `items: [{ product_id, quantity }]` |
| `GET /api/orders`, `GET /api/orders/:id` | Logged in | Customers see their own, admins see all |
| `PATCH, DELETE /api/orders/:id` | Admin | `status`, `awb`, `courier`, `is_Active`, the names and `address` |

Lists take `?limit=` (up to 100, default 50) and `?offset=`.
