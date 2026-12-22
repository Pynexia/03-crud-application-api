# Task 3 - CRUD Application API

Complete **Product Inventory CRUD API** built with **Node.js, Express, Sequelize ORM and PostgreSQL**.

## Architecture

```text
src/
  config/        validated environment and Sequelize connection
  models/        Sequelize Product model (constraints, validation, indexes)
  views/         JSON product presenter
  controllers/   HTTP request/response handling
  services/      CRUD business logic and filtered/paginated database queries
  routes/        versioned REST routes
  middlewares/   validation, origin checks, JSON enforcement, errors
  validators/    Zod input schemas
  utils/         ApiError, async handler, helpers, constants
  app.js         Express application and security middleware
  server.js      startup, ORM sync and graceful shutdown
```

## Run with Docker

```bash
cp .env.example .env
# Edit .env and set a strong DB_PASSWORD
docker compose up --build
```

API: `http://localhost:3002`  
Health: `GET http://localhost:3002/health`

PostgreSQL is not published to the host.

Stop:

```bash
docker compose down
```

Remove the database volume too:

```bash
docker compose down -v
```

## Run locally without Docker

Requires PostgreSQL and Node.js 20+.

```bash
npm install
cp .env.example .env
# Set DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD for your PostgreSQL
npm start
npm test
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | PostgreSQL connection |
| `DB_SSL` | Enable TLS certificate verification for PostgreSQL |
| `DB_POOL_MAX` | Sequelize connection pool size |
| `CORS_ORIGINS` | Comma-separated browser-origin allowlist; no `*` in production |
| `TRUST_PROXY` | Set `true` only behind a trusted reverse proxy |
| `RATE_LIMIT_WINDOW_MINUTES` / `RATE_LIMIT_MAX` | API rate limit |

## Product record

| Field | Rules |
| --- | --- |
| `name` | Required string, 1-120 characters |
| `sku` | Required unique code, 3-32 chars, uppercase letters/numbers/`.`/`_`/`-` |
| `description` | Optional string up to 2000 chars, or `null` |
| `category` | Required string, 2-60 chars |
| `price` | Required non-negative number, max 2 decimals, stored as `DECIMAL(12,2)` |
| `quantity` | Integer `0..1000000`; defaults to `0` on create |
| `status` | `active`, `inactive` or `discontinued`; defaults to `active` |

API responses return `price` as a fixed two-decimal string such as `"79.99"`.

## API endpoints

Base URL: `/api/v1`

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/products` | List products with filtering, search, sorting and pagination |
| `POST` | `/products` | Create a product (`201` + `Location`) |
| `GET` | `/products/:id` | Retrieve one product by UUID |
| `PUT` | `/products/:id` | Full replace (`name`, `sku`, `category`, `price`, `quantity` required) |
| `PATCH` | `/products/:id` | Partial update of allowed fields |
| `DELETE` | `/products/:id` | Delete a product (`204`) |

### List query parameters

| Parameter | Values |
| --- | --- |
| `search` | Case-insensitive search in name, SKU, description and category |
| `category` | Exact category match |
| `status` | `active`, `inactive`, `discontinued` |
| `minPrice`, `maxPrice` | Inclusive price range; `minPrice <= maxPrice` |
| `page` | Integer >= 1 (default `1`) |
| `limit` | Integer `1..100` (default `20`) |
| `sort` | `newest`, `oldest`, `name`, `price_asc`, `price_desc`, `quantity_asc`, `quantity_desc` |

## Examples

### Create

```bash
curl -i -X POST http://localhost:3002/api/v1/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mechanical Keyboard",
    "sku": "KB-001",
    "description": "Hot-swappable mechanical keyboard",
    "category": "Electronics",
    "price": 79.99,
    "quantity": 12,
    "status": "active"
  }'
```

### List, search, filter and sort

```bash
curl "http://localhost:3002/api/v1/products?search=keyboard&category=Electronics&status=active&minPrice=50&maxPrice=100&page=1&limit=10&sort=price_asc"
```

### Retrieve one

```bash
curl http://localhost:3002/api/v1/products/<PRODUCT_ID>
```

### Full replace with PUT

```bash
curl -X PUT http://localhost:3002/api/v1/products/<PRODUCT_ID> \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Mechanical Keyboard Pro",
    "sku": "KB-001",
    "description": "Updated model",
    "category": "Electronics",
    "price": 99.5,
    "quantity": 8,
    "status": "active"
  }'
```

### Partial update with PATCH

```bash
curl -X PATCH http://localhost:3002/api/v1/products/<PRODUCT_ID> \
  -H "Content-Type: application/json" \
  -d '{"price": 89.99, "quantity": 20, "status": "inactive"}'
```

Clear a description:

```bash
curl -X PATCH http://localhost:3002/api/v1/products/<PRODUCT_ID> \
  -H "Content-Type: application/json" \
  -d '{"description": null}'
```

### Delete

```bash
curl -i -X DELETE http://localhost:3002/api/v1/products/<PRODUCT_ID>
```

## Response format

Success:

```json
{
  "success": true,
  "data": {
    "id": "8f9d1a2b-3c4d-4e5f-8a9b-0c1d2e3f4a5b",
    "name": "Mechanical Keyboard",
    "sku": "KB-001",
    "description": "Hot-swappable mechanical keyboard",
    "category": "Electronics",
    "price": "79.99",
    "quantity": 12,
    "status": "active",
    "createdAt": "2026-12-22T12:00:00.000Z",
    "updatedAt": "2026-12-22T12:00:00.000Z"
  }
}
```

List:

```json
{
  "success": true,
  "data": [],
  "meta": { "total": 0, "page": 1, "limit": 20, "pages": 0 }
}
```

Error:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "price", "message": "Price can have at most 2 decimal places" }]
}
```

## Security measures

- Sequelize ORM with parameterized queries; no raw SQL strings.
- Zod `.strict()` schemas reject unknown fields and mass assignment.
- UUID, SKU, price, quantity, status and pagination validation.
- LIKE special characters are escaped before search patterns are built.
- Unique SKU conflicts return `409` without leaking database details.
- Helmet security headers and restrictive CSP for a JSON-only API.
- CORS allowlist and Origin verification on state-changing requests.
- `application/json` enforcement on requests with a body; 32 KB body limit.
- Rate limiting, malformed JSON handling and generic `500` responses.
- Non-root container, read-only filesystem, `cap_drop: ALL`, `no-new-privileges`.
- PostgreSQL is only reachable on the internal Docker network.
