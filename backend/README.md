# AYWISE Laravel API

Laravel 12 API for the existing MariaDB schema in `aywise_db.sql`. The SQL dump contains table definitions, indexes, constraints, and order pickup triggers; it contains no sample rows or owner account.

## Local setup

1. Create the `aywise_db` database in MariaDB/MySQL and import the provided `aywise_db.sql` schema using phpMyAdmin or the MySQL client. This project does not import or reset the database automatically.
2. Copy `.env.example` to `.env` if needed, then set `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, and `FRONTEND_URL` for your machine.
3. Run `php artisan key:generate`.
4. Run `php artisan migrate`.A The existing `users` table is detected and left intact; Laravel adds its support tables and Sanctum's `personal_access_tokens` table.
5. Create your owner account with `php artisan aywise:create-owner`. The command asks for a name, email, and password; no credentials are stored in the repository.
6. Start the API with `php artisan serve --host=127.0.0.1 --port=8000`.

The Vite frontend calls `http://127.0.0.1:8000/api/v1` by default. Override it with `VITE_API_URL` in the frontend environment when needed. Set `FRONTEND_URL` to the actual browser origin so the API's CORS policy accepts the frontend.

## Authentication

`POST /api/v1/login` accepts `{ "email": "...", "password": "..." }` and returns a Sanctum bearer token. Send it as `Authorization: Bearer <token>`. `POST /api/v1/logout` revokes the current token; `GET /api/v1/me` returns the signed-in owner.

## Endpoints

- `GET /api/v1/dashboard?month=YYYY-MM`
- CRUD: `customers`, `measurements`, `services`, `orders`, `payments`, `incomes`, `expenses`
- `GET /api/v1/analysis?month=YYYY-MM` calculates and stores a monthly Fuzzy Mamdani recommendation from the sum of order detail quantities (all orders are included, including repeated orders from one customer) and income totals. The input parameters for both variables are derived from monthly history through the selected month using the historical minimum, average, and maximum; months without activity between the first recorded month and the selected month count as zero. The calculation uses MIN implication, MAX aggregation, and Centroid defuzzification. The response includes the derived `parameters` for order units and revenue.

Dashboard order totals, daily trends, and order status summaries also sum `order_details.quantity`; paginated order rows and their pagination metadata continue to count order transactions.

Orders are created with one or more `details` items. Creating an order creates its initial `Belum Bayar` payment row. Marking a payment `Lunas` records its income automatically. Pickup status is allowed only after work is complete and payment is settled; this also matches the database trigger.
