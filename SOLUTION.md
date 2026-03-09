# SOLUTION.md

## Process

Before writing any code, I started with **system design and requirements analysis** to ensure a clear understanding of the problem space, actors, and edge cases. This produced three planning documents:

- **[docs/PRD.md](docs/PRD.md)** — Product Requirements Document defining actors, entities, functional requirements, non-functional requirements, and success criteria.
- **[docs/USER_STORIES.md](docs/USER_STORIES.md)** — 17 user stories with detailed acceptance criteria covering all APIs, cart lifecycle, concurrency, and error handling.
- **[docs/USER_FLOWS.md](docs/USER_FLOWS.md)** — ASCII flow diagrams for back-office management, customer shopping, checkout (happy + failure paths), stock reservation concurrency, cart expiry, and the discount engine.

These documents guided every implementation decision and ensured nothing from the requirements was missed.

## Implementation Approach

### Architecture
The API follows a **modular, layered architecture** aligned with NestJS conventions:

- **Modules**: Three domain modules (`ProductsModule`, `CartsModule`, `DiscountsModule`), each self-contained with its own controller, service, repository, DTOs, and entities.
- **Controllers**: Handle HTTP request/response mapping. No business logic.
- **Services**: Own all business logic — stock reservation, cart lifecycle, discount application, validation.
- **Repositories**: Abstract data access via a generic `BaseRepository<T>` interface with an `InMemoryRepository<T>` implementation. Services never touch storage directly.

### Repository Pattern
A generic `BaseRepository<T>` interface defines standard CRUD operations (`findAll`, `findById`, `create`, `update`, `delete`). Each domain has a concrete repository extending `InMemoryRepository<T>` with domain-specific queries (e.g., `CartsRepository.findActiveByStatus()`, `DiscountsRepository.findActive()`). This enables:
- Swapping to a real database (TypeORM/Prisma) by replacing the repository implementation — zero service changes
- Easy mocking in unit tests

### Stock Reservation
Stock is reserved immediately when items are added to a cart, not at checkout. This prevents overselling in concurrent scenarios. The Node.js event loop ensures stock check + decrement is atomic within a single tick.

### Cart Expiry
A hybrid approach: lazy expiry check on every cart access + a background `setInterval` (every 30s) as a safety net. Expired carts release all reserved stock automatically.

### Discount Engine
The discount service evaluates all active discounts against cart items at checkout, accumulating savings. Each discount type has its own calculation method, dispatched via a `switch` on `discount.type`. All qualifying discounts stack by default.

**Supported Discount Types:**

| Type | Rule Config | Logic |
|------|-------------|-------|
| `PERCENTAGE` | `{ percentage: number, productId?: string }` | Applies X% off a specific product's line total. If `productId` is omitted, applies to the entire cart subtotal. |
| `BUY_X_GET_Y` | `{ productId: string, buyQuantity: number, freeQuantity: number }` | For every group of `buyQuantity + freeQuantity` units of the specified product, `freeQuantity` units are free. e.g., Buy 2 Get 1 Free: for every 3 units, 1 is free. Partial groups don't qualify. |
| `FIXED_AMOUNT` | `{ amount: number, minimumCartTotal: number }` | Flat discount of `amount` when the cart subtotal meets or exceeds `minimumCartTotal`. Savings are capped at the subtotal to prevent negative totals. |

**How it works at checkout:**
1. Load all active discounts from the repository
2. For each discount, calculate savings based on the cart items and subtotal
3. Round each savings to 2 decimal places
4. Return the list of applied discounts with their individual savings
5. The cart service sums all savings and subtracts from the subtotal

### Global Response Structure
All API responses follow a consistent envelope format via a global `ResponseInterceptor` and `GlobalExceptionFilter`:

**Success responses:**
```json
{
  "success": true,
  "data": { ... },
  "timestamp": "2026-03-07T14:53:06.603Z"
}
```

**Error responses:**
```json
{
  "success": false,
  "statusCode": 400,
  "error": "Insufficient Stock",
  "message": "Insufficient stock for \"Laptop\": requested 5, available 2",
  "timestamp": "2026-03-07T14:53:06.603Z"
}
```

Checkout conflicts include a `details` field with `shortages` array for actionable client-side handling.

### Domain Exceptions
Custom exception classes replace generic NestJS exceptions for clearer semantics:

| Exception | Status | Used When |
|-----------|--------|-----------|
| `InsufficientStockException` | 400 | Adding to cart or reserving more stock than available |
| `CartExpiredException` | 410 Gone | Accessing a cart inactive for > 2 minutes |
| `CartCheckedOutException` | 400 | Attempting to modify or re-checkout a completed cart |
| `CheckoutConflictException` | 409 Conflict | Checkout fails due to stock shortages (includes item-level details) |

All domain exceptions extend `HttpException`, so the global filter handles them uniformly.

### Validation
DTOs use `class-validator` decorators, enforced globally via NestJS `ValidationPipe` with `whitelist: true` and `transform: true`.

### API Specification (OpenAPI/Swagger)
The API is fully documented with OpenAPI 3.0 via `@nestjs/swagger`. Every controller, endpoint, DTO, and entity is annotated with Swagger decorators (`@ApiTags`, `@ApiOperation`, `@ApiResponse`, `@ApiParam`, `@ApiProperty`). Start the server and visit **[http://localhost:3000/api](http://localhost:3000/api)** for the interactive Swagger UI — the reviewer can explore and test all endpoints directly from the browser.

**Postman / curl users:** Import the OpenAPI spec directly into Postman via `http://localhost:3000/api-json` (Import → Link) to get all 15 endpoints pre-configured with request schemas.

## How to Run the Application

```bash
npm install
npm run start:dev   # development mode
npm start           # standard mode (submission validation)
```

## How to Run the Tests

```bash
npm run test        # unit + integration/E2E
```

## Assumptions

### Actor Separation Without Authentication
The exercise excludes authentication/authorization. The two actors (Customer, Back-office Operative) are distinguished by API convention alone:
- **Back-office endpoints**: `POST /products`, `PATCH /products/:id`, `DELETE /products/:id`, `POST /discounts`, `PATCH /discounts/:id`
- **Customer endpoints**: Cart operations, read-only product/discount access

No enforcement layer exists — the reviewer "impersonates" each actor by calling the appropriate endpoints. In production, a `@Roles()` decorator with a NestJS Guard would enforce RBAC via JWT/session claims. The API structure is designed so that adding a guard layer requires zero route changes.

### Stock Reservation Strategy
Stock is reserved at add-to-cart time (not at checkout). This prevents the frustrating scenario where a customer fills their cart only to find items unavailable at checkout. The 2-minute cart expiry ensures reserved stock is released if a customer abandons their session.

### Cart Expiry Mechanism
A cart is considered inactive if no mutations (add, update, remove) have occurred for 2 minutes. Read-only access (viewing the cart) does not reset the timer. Expired carts release all reserved stock and cannot be modified or checked out.

### Discount Stacking
All qualifying discounts are applied at checkout. Discounts stack by default — there is no exclusivity logic. In production, an `exclusive` flag and priority system would prevent incompatible discount combinations.

### Checkout is All-or-Nothing
If any item in the cart has insufficient stock at checkout, the entire checkout fails. Partial checkout is not supported. The error response lists which items are short and their available quantities so the customer can adjust.

### No Pagination
List endpoints return all records. In production, cursor-based or offset pagination would be added for scalability.

### No Idempotency or Retry Handling
Cart operations (add item, update quantity, checkout) are not idempotent — retrying a failed request (e.g., due to network timeout) could result in duplicate additions or double stock reservations. In production, an idempotency key (passed via `Idempotency-Key` header) would be stored server-side with its response, ensuring repeated requests with the same key return the cached result rather than re-executing the operation.

### In-Memory Storage
All data is stored in memory via the Repository Pattern. A generic `BaseRepository<T>` interface is backed by `InMemoryRepository<T>` (using `Map<string, T>` internally). Each domain module has its own concrete repository registered as a NestJS provider. Data is lost on application restart. Migrating to a real database requires only swapping the repository implementation — services and controllers remain unchanged.