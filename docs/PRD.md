# Product Requirements Document (PRD)

## Retail Shopping Cart API

### 1. Purpose

Build a RESTful API for a retail shopping cart system that enables customers to browse products, manage carts, and checkout — while back-office operatives manage catalogue data (products, stock, discounts). The system handles concurrent shoppers, stock reservations, automatic discount application, and cart expiry.

### 2. Actors

| Actor | Description |
|-------|-------------|
| **Customer** | Browses products, manages cart, checks out |
| **Back-office Operative** | Creates/updates products, manages discounts, adjusts stock |

### 3. Technical Constraints

- **Stack**: NestJS + TypeScript (strict)
- **Database**: In-memory only — no external DB
- **Auth**: None required
- **Deployment**: Local only — `npm install && npm start`
- **Frontend**: None — API only

### 4. Functional Requirements

#### 4.1 Product Catalogue API

| Capability | Actor | Priority |
|-----------|-------|----------|
| List all products (with stock info) | Customer / Back-office | P0 |
| Get product details (with stock info) | Customer / Back-office | P0 |
| Create a product | Back-office | P0 |
| Update a product (name, price, description, stock) | Back-office | P0 |
| Delete a product | Back-office | P0 |

**Product Entity**:
- `id` (UUID, auto-generated)
- `name` (string, required)
- `description` (string, optional)
- `price` (number, required, > 0)
- `stock` (integer, required, >= 0)
- `createdAt` / `updatedAt` (timestamps)

#### 4.2 Shopping Cart API

| Capability | Actor | Priority |
|-----------|-------|----------|
| Create a cart | Customer | P0 |
| Get cart details with calculated totals | Customer | P0 |
| Add item to cart | Customer | P0 |
| Update cart item quantity | Customer | P0 |
| Remove item from cart | Customer | P0 |
| Checkout cart | Customer | P0 |

**Cart Entity**:
- `id` (UUID, auto-generated)
- `items` (array of cart items)
- `status` (enum: `ACTIVE`, `CHECKED_OUT`, `EXPIRED`)
- `lastActivityAt` (timestamp — updated on every cart mutation)
- `createdAt` / `updatedAt` (timestamps)

**Cart Item Entity**:
- `productId` (UUID, references Product)
- `productName` (string, snapshotted at add time — for display in cart and checkout summary)
- `quantity` (integer, >= 1)
- `unitPrice` (number, snapshotted at add time)

#### 4.3 Discount Catalogue API

| Capability | Actor | Priority |
|-----------|-------|----------|
| List active discounts | Customer / Back-office | P0 |
| Get discount details | Customer / Back-office | P0 |
| Create a discount | Back-office | P0 |
| Update a discount | Back-office | P0 |

**Discount Types** (engine must support multiple — implementation choice):

| Type | Description | Example |
|------|-------------|---------|
| **Percentage Off** | X% off a specific product or entire cart | 10% off all electronics |
| **Buy X Get Y Free** | Purchase X units, get Y free | Buy 2 get 1 free |
| **Fixed Amount Off** | Flat discount when cart meets a threshold | $15 off orders over $100 |

**Discount Entity**:
- `id` (UUID, auto-generated)
- `name` (string, required)
- `type` (enum: discount type)
- `rule` (object — type-specific configuration)
- `active` (boolean, default `true`)
- `createdAt` / `updatedAt` (timestamps)

#### 4.4 Checkout Logic

1. Validate all cart items have sufficient stock (including stock already reserved by other active carts).
2. If any item has insufficient stock — **fail the entire checkout** with an actionable error listing which items are short and available quantities.
3. Apply qualifying discounts automatically via the discount engine.
4. Deduct stock from the product catalogue.
5. Mark the cart as `CHECKED_OUT`.
6. Return `201 Created` with a complete purchase summary: items, quantities, unit prices, discounts applied, subtotal, total.

> **Note:** Discounts are also calculated and displayed when viewing a cart (`GET /carts/:id`), giving customers a preview of applicable savings before checkout.

#### 4.5 Stock Reservation & Concurrency

- When an item is added to a cart, stock is **reserved** (decremented from available stock visible to other customers).
- If two customers compete for remaining stock, the first to add/checkout wins; the second gets an insufficient-stock error.
- Reservations are **released** if the cart is inactive for **2 minutes** (no mutations within that window).
- The cart status transitions to `EXPIRED` upon release.

#### 4.6 Cart Lifecycle

```
ACTIVE ──(checkout)──> CHECKED_OUT
  │
  └──(2 min inactivity)──> EXPIRED (stock released)
```

### 5. Non-Functional Requirements

| Requirement | Detail |
|------------|--------|
| **Concurrency** | Multiple active cart sessions in parallel; thread-safe stock operations |
| **Error Handling** | Global response envelope: success responses wrapped in `{ success, data, timestamp }`, errors in `{ success, statusCode, error, message, timestamp }`. Domain-specific exception classes for clear error semantics. Meaningful HTTP status codes; actionable messages |
| **Testing** | Unit tests for services/discount engine; Integration/E2E tests for API flows |
| **Documentation** | SOLUTION.md with approach, run instructions, test instructions, assumptions |
| **API Specification** | Interactive OpenAPI/Swagger documentation at `/api` for reviewer convenience |
| **Performance** | In-memory storage — all operations should be sub-millisecond |

### 6. Out of Scope

- Authentication / Authorization
- Payment gateway integration (simulated)
- Frontend / UI
- Cloud deployment
- Persistent database
- Postman collection (optional)

### 7. Success Criteria

A reviewer can:
1. `npm install && npm start` — app runs immediately
2. `npm run test` — all tests pass
3. Impersonate back-office: CRUD products and discounts
4. Impersonate customer: browse products, manage cart, checkout
5. Observe stock updates after checkout
6. Observe checkout blocked on insufficient stock
7. Observe multiple parallel cart sessions
8. Observe stock released after 2-minute cart inactivity